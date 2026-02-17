import { LoggerService } from './logger.service';

describe('LoggerService', () => {
  let logger: LoggerService;
  let consoleSpy: {
    log: jest.SpyInstance;
    warn: jest.SpyInstance;
    error: jest.SpyInstance;
    debug: jest.SpyInstance;
  };

  beforeEach(() => {
    logger = new LoggerService();
    consoleSpy = {
      log: jest.spyOn(console, 'log').mockImplementation(),
      warn: jest.spyOn(console, 'warn').mockImplementation(),
      error: jest.spyOn(console, 'error').mockImplementation(),
      debug: jest.spyOn(console, 'debug').mockImplementation(),
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.DEBUG;
    delete process.env.VERBOSE;
  });

  describe('setContext', () => {
    it('should set context and return this for chaining', () => {
      const result = logger.setContext('TestContext');
      expect(result).toBe(logger);
    });

    it('should prefix messages with context after setting', () => {
      logger.setContext('TestContext');
      logger.info('test message');
      expect(consoleSpy.log).toHaveBeenCalledWith('[TestContext] test message');
    });
  });

  describe('child', () => {
    it('should create a new logger with the given context', () => {
      const childLogger = logger.child('ChildContext');
      expect(childLogger).toBeInstanceOf(LoggerService);
      expect(childLogger).not.toBe(logger);
    });

    it('should use child context in messages', () => {
      const childLogger = logger.child('ChildContext');
      childLogger.info('child message');
      expect(consoleSpy.log).toHaveBeenCalledWith('[ChildContext] child message');
    });
  });

  describe('log', () => {
    it('should log message without context', () => {
      logger.log('test message');
      expect(consoleSpy.log).toHaveBeenCalledWith('test message');
    });

    it('should log message with inline context', () => {
      logger.log('test message', 'InlineContext');
      expect(consoleSpy.log).toHaveBeenCalledWith('[InlineContext] test message');
    });

    it('should prefer inline context over set context', () => {
      logger.setContext('SetContext');
      logger.log('test message', 'InlineContext');
      expect(consoleSpy.log).toHaveBeenCalledWith('[InlineContext] test message');
    });
  });

  describe('info', () => {
    it('should log info message', () => {
      logger.info('info message');
      expect(consoleSpy.log).toHaveBeenCalledWith('info message');
    });

    it('should use context if set', () => {
      logger.setContext('InfoContext');
      logger.info('info message');
      expect(consoleSpy.log).toHaveBeenCalledWith('[InfoContext] info message');
    });
  });

  describe('warn', () => {
    it('should log warning message', () => {
      logger.warn('warning message');
      expect(consoleSpy.warn).toHaveBeenCalledWith('warning message');
    });

    it('should use context if set', () => {
      logger.setContext('WarnContext');
      logger.warn('warning message');
      expect(consoleSpy.warn).toHaveBeenCalledWith('[WarnContext] warning message');
    });

    it('should use inline context', () => {
      logger.warn('warning message', 'InlineContext');
      expect(consoleSpy.warn).toHaveBeenCalledWith('[InlineContext] warning message');
    });
  });

  describe('error', () => {
    it('should log error message', () => {
      logger.error('error message');
      expect(consoleSpy.error).toHaveBeenCalledWith('error message');
    });

    it('should log error with trace', () => {
      logger.error('error message', 'stack trace');
      expect(consoleSpy.error).toHaveBeenCalledWith('error message');
      expect(consoleSpy.error).toHaveBeenCalledWith('stack trace');
    });

    it('should use context if set', () => {
      logger.setContext('ErrorContext');
      logger.error('error message');
      expect(consoleSpy.error).toHaveBeenCalledWith('[ErrorContext] error message');
    });
  });

  describe('debug', () => {
    it('should not log when DEBUG is not set', () => {
      logger.debug('debug message');
      expect(consoleSpy.debug).not.toHaveBeenCalled();
    });

    it('should log when DEBUG is set', () => {
      process.env.DEBUG = 'true';
      logger.debug('debug message');
      expect(consoleSpy.debug).toHaveBeenCalledWith('debug message');
    });

    it('should use context when DEBUG is set', () => {
      process.env.DEBUG = 'true';
      logger.setContext('DebugContext');
      logger.debug('debug message');
      expect(consoleSpy.debug).toHaveBeenCalledWith('[DebugContext] debug message');
    });
  });

  describe('verbose', () => {
    it('should not log when VERBOSE is not set', () => {
      logger.verbose('verbose message');
      expect(consoleSpy.log).not.toHaveBeenCalled();
    });

    it('should log when VERBOSE is set', () => {
      process.env.VERBOSE = 'true';
      logger.verbose('verbose message');
      expect(consoleSpy.log).toHaveBeenCalledWith('verbose message');
    });
  });

  describe('scrapeProgress', () => {
    it('should log scrape progress with correct format', () => {
      logger.scrapeProgress('example.com', 5, 25, 'https://example.com/jobs');
      expect(consoleSpy.log).toHaveBeenCalledWith(
        '[example.com] Page 5: Scraped 25 jobs from https://example.com/jobs',
      );
    });
  });

  describe('endpointFound', () => {
    it('should log endpoint discovery with correct format', () => {
      logger.endpointFound(
        'https://example.com',
        '/careers',
        'https://example.com/careers/SearchJobs',
      );
      expect(consoleSpy.log).toHaveBeenCalledWith(
        '[https://example.com] Found endpoint: /careers -> https://example.com/careers/SearchJobs',
      );
    });
  });

  describe('discoveryStats', () => {
    it('should log discovery statistics with correct format', () => {
      logger.discoveryStats('Discovered from crt.sh', 42);
      expect(consoleSpy.log).toHaveBeenCalledWith('Discovered from crt.sh: 42');
    });
  });
});
