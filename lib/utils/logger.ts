export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

class Logger {
  private static instance: Logger;
  private initialized = false;
  private logLevel: LogLevel;

  private constructor() {
    // Set log level based on environment
    const envLogLevel = process.env.LOG_LEVEL?.toUpperCase();
    this.logLevel = LogLevel[envLogLevel as keyof typeof LogLevel] ?? 
                   (process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG);
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel;
  }

  private formatMessage(level: string, component: string, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const base = `[${level}] [${component}] ${message}`;
    
    if (data !== undefined) {
      if (typeof data === 'object') {
        return `${base} ${JSON.stringify(data, null, 2)}`;
      }
      return `${base} ${data}`;
    }
    
    return base;
  }

  debug(component: string, message: string, data?: any): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.log(this.formatMessage('DEBUG', component, message, data));
    }
  }

  info(component: string, message: string, data?: any): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(this.formatMessage('INFO', component, message, data));
    }
  }

  warn(component: string, message: string, data?: any): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(this.formatMessage('WARN', component, message, data));
    }
  }

  error(component: string, message: string, error?: any): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error(this.formatMessage('ERROR', component, message, error));
    }
  }

  // Special method for singleton initialization messages
  private static initMessages = new Set<string>();
  
  initOnce(component: string, message: string): void {
    const key = `${component}:${message}`;
    if (!Logger.initMessages.has(key)) {
      Logger.initMessages.add(key);
      this.debug(component, message);
    }
  }

  // Helper for API route logging
  apiRoute(method: string, path: string, status: number, duration: number): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(`[INFO] [API] ${method} ${path} ${status} in ${duration}ms`);
    }
  }
}

export const logger = Logger.getInstance();