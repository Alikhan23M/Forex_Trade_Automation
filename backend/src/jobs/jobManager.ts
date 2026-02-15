import { logger } from '../utils/logger';
import TradeSchedulerJob from './tradeScheduler.job';

const log = logger.child({ service: 'JobManager' });

export class JobManager {
  private static instance: JobManager;
  private jobs: Map<string, any> = new Map();
  private isRunning = false;

  private constructor() {}

  public static getInstance(): JobManager {
    if (!JobManager.instance) {
      JobManager.instance = new JobManager();
    }
    return JobManager.instance;
  }

  public async start(): Promise<void> {
    if (this.isRunning) {
      log.warn('Job manager is already running');
      return;
    }

    this.isRunning = true;
    log.info('Starting job manager');

    try {
      // Start trade scheduler job
      await TradeSchedulerJob.start();
      this.jobs.set('tradeScheduler', TradeSchedulerJob);
      log.info('Trade scheduler job started');

      // Add other jobs here as needed
      // await SomeOtherJob.start();
      // this.jobs.set('someOtherJob', SomeOtherJob);

      log.info(`Job manager started with ${this.jobs.size} jobs running`);
    } catch (error) {
      log.error('Error starting job manager:', error);
      throw error;
    }
  }

  public async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    log.info('Stopping job manager');

    try {
      // Stop all jobs
      for (const [name, job] of this.jobs) {
        if (job.stop && typeof job.stop === 'function') {
          await job.stop();
          log.info(`Stopped job: ${name}`);
        }
      }

      this.jobs.clear();
      this.isRunning = false;
      log.info('Job manager stopped');
    } catch (error) {
      log.error('Error stopping job manager:', error);
      throw error;
    }
  }

  public getJobStatus(): any {
    const status: any = {
      isRunning: this.isRunning,
      jobs: {}
    };

    for (const [name, job] of this.jobs) {
      status.jobs[name] = {
        isRunning: job.isRunning || false,
        // Add other job-specific status information
      };
    }

    return status;
  }

  public async restartJob(jobName: string): Promise<void> {
    const job = this.jobs.get(jobName);
    if (!job) {
      throw new Error(`Job ${jobName} not found`);
    }

    if (job.stop && typeof job.stop === 'function') {
      await job.stop();
    }

    if (job.start && typeof job.start === 'function') {
      await job.start();
    }

    log.info(`Restarted job: ${jobName}`);
  }
}

// Export singleton instance
export default JobManager.getInstance();