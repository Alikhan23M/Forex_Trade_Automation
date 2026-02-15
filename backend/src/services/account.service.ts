import { prisma } from '../server';
import { OANDAService, createOANDAService } from './oanda.service';
import { AppError } from '../middleware/errorHandler';

export class AccountService {
  /**
   * Get all accounts for a user
   */
  static async getUserAccounts(userId: string) {
    try {
      const accounts = await prisma.account.findMany({
        where: { userId },
        select: {
          id: true,
          broker: true,
          accountId: true,
          environment: true,
          status: true,
          balance: true,
          currency: true,
          createdAt: true,
          updatedAt: true
        }
      });

      // Format the response to hide sensitive information
      return accounts.map(account => ({
        id: account.id,
        broker: account.broker,
        accountId: account.accountId,
        environment: account.environment,
        status: account.status,
        balance: Number(account.balance), // Convert Decimal to number
        currency: account.currency,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt
      }));
    } catch (error) {
      console.error('Error fetching user accounts:', error);
      throw new AppError('Failed to fetch accounts', 500);
    }
  }

  /**
   * Add a new account
   */
  static async addAccount(
    userId: string, 
    broker: string, 
    accountId: string, 
    apiKey: string, 
    environment: string
  ) {
    try {
      // Validate broker
      if (broker.toLowerCase() !== 'oanda') {
        throw new AppError('Currently only OANDA is supported as a broker', 400);
      }

      // Validate environment
      if (!['practice', 'live'].includes(environment.toLowerCase())) {
        throw new AppError('Environment must be either "practice" or "live"', 400);
      }

      // Validate OANDA credentials by attempting to connect
      const oandaService = createOANDAService(apiKey, accountId, environment as 'practice' | 'live');
      const isValid = await oandaService.validateConnection();
      
      if (!isValid) {
        throw new AppError('Invalid OANDA credentials. Please check your API key and account ID.', 401);
      }

      // Check if account already exists
      const existingAccount = await prisma.account.findFirst({
        where: {
          userId,
          accountId
        }
      });

      if (existingAccount) {
        throw new AppError('Account with this ID already exists for this user', 409);
      }

      console.log('user id ', userId)

      // Create the account in the database
      const account = await prisma.account.create({
        data: {
          userId,
          broker: broker.toLowerCase(),
          accountId,
          apiKey, // This will be encrypted in the database
          environment: environment.toLowerCase(),
          status: 'active',
          balance: 0, // Initial balance will be updated after successful connection
          currency: 'USD' // Default currency
        }
      });

      // Update balance after successful connection
      try {
        const accountBalance = await oandaService.getAccountInfo();
        if (accountBalance) {
          await prisma.account.update({
            where: { id: account.id },
            data: {
              balance: accountBalance.balance,
              currency: accountBalance.currency
            }
          });
        }
      } catch (balanceError) {
        console.error('Error updating account balance:', balanceError);
        // Continue with account creation even if balance update fails
      }

      // Return account without sensitive information
      return {
        id: account.id,
        broker: account.broker,
        accountId: account.accountId,
        environment: account.environment,
        status: account.status,
        balance: Number(account.balance),
        currency: account.currency,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      
      console.error('Error adding account:', error);
      throw new AppError('Failed to add account', 500);
    }
  }

  /**
   * Get account by ID
   */
  static async getAccountById(accountId: string, userId: string) {
    try {
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId
        },
        select: {
          id: true,
          broker: true,
          accountId: true,
          environment: true,
          status: true,
          balance: true,
          currency: true,
          createdAt: true,
          updatedAt: true
        }
      });

      if (!account) {
        return null;
      }

      return {
        id: account.id,
        broker: account.broker,
        accountId: account.accountId,
        environment: account.environment,
        status: account.status,
        balance: Number(account.balance),
        currency: account.currency,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt
      };
    } catch (error) {
      console.error('Error fetching account:', error);
      throw new AppError('Failed to fetch account', 500);
    }
  }

  /**
   * Update account
   */
  static async updateAccount(
    accountId: string, 
    userId: string, 
    updateData: { apiKey?: string; environment?: string }
  ) {
    try {
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId
        }
      });

      if (!account) {
        throw new AppError('Account not found', 404);
      }

      // If API key is being updated, validate the new credentials
      if (updateData.apiKey) {
        const oandaService = createOANDAService(updateData.apiKey, account.accountId, account.environment as 'practice' | 'live');
        const isValid = await oandaService.validateConnection();
        
        if (!isValid) {
          throw new AppError('Invalid OANDA credentials. Please check your API key.', 401);
        }
      }

      const updatedAccount = await prisma.account.update({
        where: { id: accountId },
        data: {
          ...(updateData.apiKey && { apiKey: updateData.apiKey }),
          ...(updateData.environment && { environment: updateData.environment })
        }
      });

      return {
        id: updatedAccount.id,
        broker: updatedAccount.broker,
        accountId: updatedAccount.accountId,
        environment: updatedAccount.environment,
        status: updatedAccount.status,
        balance: Number(updatedAccount.balance),
        currency: updatedAccount.currency,
        createdAt: updatedAccount.createdAt,
        updatedAt: updatedAccount.updatedAt
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      
      console.error('Error updating account:', error);
      throw new AppError('Failed to update account', 500);
    }
  }

  /**
   * Get account balance
   */
  static async getAccountBalance(accountId: string, userId: string) {
    try {
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId
        }
      });

      if (!account) {
        throw new AppError('Account not found', 404);
      }

      // Create OANDA service to fetch real balance
      const oandaService = createOANDAService(account.apiKey, account.accountId, account.environment as 'practice' | 'live');
      const accountDetails = await oandaService.getAccountInfo();

      // Update the balance in database
      await prisma.account.update({
        where: { id: accountId },
        data: {
          balance: accountDetails?.balance || account.balance,
          currency: accountDetails?.currency || account.currency
        }
      });

      return {
        total: accountDetails?.balance || Number(account.balance),
        available: accountDetails?.marginAvailable || 0,
        margin: accountDetails?.marginUsed || 0,
        unrealizedPnL: accountDetails?.unrealizedPL || 0,
        currency: accountDetails?.currency || account.currency
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      
      console.error('Error fetching account balance:', error);
      throw new AppError('Failed to fetch account balance', 500);
    }
  }

  /**
   * Remove account
   */
  static async removeAccount(accountId: string, userId: string) {
    try {
      const result = await prisma.account.delete({
        where: {
          id: accountId,
          userId
        }
      });

      return {
        id: result.id,
        broker: result.broker,
        accountId: result.accountId,
        message: 'Account removed successfully'
      };
    } catch (error) {
      console.error('Error removing account:', error);
      throw new AppError('Failed to remove account', 500);
    }
  }

  /**
   * Refresh account data from broker
   */
  static async refreshAccountData(accountId: string, userId: string) {
    try {
      const account = await prisma.account.findFirst({
        where: {
          id: accountId,
          userId
        }
      });

      if (!account) {
        throw new AppError('Account not found', 404);
      }

      // Create OANDA service to fetch latest data
      const oandaService = createOANDAService(account.apiKey, account.accountId, account.environment as 'practice' | 'live');
      const accountDetails = await oandaService.getAccountInfo();

      if (accountDetails) {
        // Update account with fresh data
        const updatedAccount = await prisma.account.update({
          where: { id: accountId },
          data: {
            balance: accountDetails.balance,
            currency: accountDetails.currency,
            status: 'active' // Reset status to active after successful refresh
          }
        });

        return {
          id: updatedAccount.id,
          broker: updatedAccount.broker,
          accountId: updatedAccount.accountId,
          environment: updatedAccount.environment,
          status: updatedAccount.status,
          balance: Number(updatedAccount.balance),
          currency: updatedAccount.currency,
          updatedAt: updatedAccount.updatedAt
        };
      }

      return null;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      
      console.error('Error refreshing account data:', error);
      throw new AppError('Failed to refresh account data', 500);
    }
  }
}