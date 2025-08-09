import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';
import { ScopesGuard } from './scopes.guard';

describe('ScopesGuard', () => {
  let guard: ScopesGuard;
  let reflector: Reflector;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScopesGuard,
        {
          provide: Reflector,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<ScopesGuard>(ScopesGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    let mockContext: ExecutionContext;

    beforeEach(() => {
      mockContext = {
        getHandler: jest.fn(),
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn(),
        }),
      } as unknown as ExecutionContext;
    });

    it('should return true when no scopes are required', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(null);

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
    });

    it('should return true when user has required scope', () => {
      const mockRequest = {
        user: {
          scopes: ['admin', 'kyc:read'],
        },
      };

      jest.spyOn(reflector, 'get').mockReturnValue(['admin']);
      jest.spyOn(mockContext.switchToHttp(), 'getRequest').mockReturnValue(mockRequest);

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
    });

    it('should return false when user does not have required scope', () => {
      const mockRequest = {
        user: {
          scopes: ['kyc:read'],
        },
      };

      jest.spyOn(reflector, 'get').mockReturnValue(['admin']);
      jest.spyOn(mockContext.switchToHttp(), 'getRequest').mockReturnValue(mockRequest);

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
    });

    it('should return false when user has no scopes', () => {
      const mockRequest = {
        user: {},
      };

      jest.spyOn(reflector, 'get').mockReturnValue(['admin']);
      jest.spyOn(mockContext.switchToHttp(), 'getRequest').mockReturnValue(mockRequest);

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
    });

    it('should return false when no user is present', () => {
      const mockRequest = {};

      jest.spyOn(reflector, 'get').mockReturnValue(['admin']);
      jest.spyOn(mockContext.switchToHttp(), 'getRequest').mockReturnValue(mockRequest);

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
    });
  });
});