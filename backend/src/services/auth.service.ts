import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../server';
import { AppError } from '../middleware/errorHandler';

interface UserPayload {
  id: string;
  email: string;
  name: string;
}

export class AuthService {
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static generateToken(payload: UserPayload): string {
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
      throw new AppError('JWT_SECRET not configured', 500);
    }
    
    return jwt.sign(payload, secret, { expiresIn: '24h' });
  }

  static verifyToken(token: string): UserPayload {
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
      throw new AppError('JWT_SECRET not configured', 500);
    }
    
    try {
      return jwt.verify(token, secret) as UserPayload;
    } catch (error) {
      throw new AppError('Invalid or expired token', 401);
    }
  }

  static async registerUser(email: string, password: string, name: string) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      throw new AppError('User with this email already exists', 409);
    }

    // Hash password
    const hashedPassword = await this.hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        provider: 'local'
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true
      }
    });

    // Create default risk settings
    await prisma.riskSettings.create({
      data: {
        userId: user.id
      }
    });

    // Generate token
    const token = this.generateToken({
      id: user.id,
      email: user.email,
      name: user.name
    });

    return {
      user,
      token
    };
  }

  static async loginUser(email: string, password: string) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user || !user.password) {
      throw new AppError('Invalid credentials', 401);
    }

    // Check password
    const isPasswordValid = await this.comparePassword(password, user.password);
    
    if (!isPasswordValid) {
      throw new AppError('Invalid credentials', 401);
    }

    // Generate token
    const token = this.generateToken({
      id: user.id,
      email: user.email,
      name: user.name
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt
      },
      token
    };
  }

  static async getUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        accounts: true,
        riskSettings: true
      }
    });
  }
}