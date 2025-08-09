import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockClient = {
    id: 'test-client-id',
    name: 'Test Client',
  };

  const mockTokenData = {
    access_token: 'test-token',
    expires_in: 900,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            validateClient: jest.fn(),
            generateToken: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getToken', () => {
    it('should return token response for valid client credentials', async () => {
      const tokenRequest = {
        grant_type: 'client_credentials',
        client_id: 'test-client-id',
        client_secret: 'test-secret',
        scope: 'kyc:submit kyc:read',
      };

      jest.spyOn(authService, 'validateClient').mockResolvedValue(mockClient);
      jest.spyOn(authService, 'generateToken').mockResolvedValue(mockTokenData);

      const result = await controller.getToken(tokenRequest);

      expect(result).toEqual({
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 900,
        scope: 'kyc:submit kyc:read',
      });

      expect(authService.validateClient).toHaveBeenCalledWith(
        'test-client-id',
        'test-secret',
      );

      expect(authService.generateToken).toHaveBeenCalledWith(
        mockClient,
        ['kyc:submit', 'kyc:read'],
      );
    });

    it('should handle empty scope', async () => {
      const tokenRequest = {
        grant_type: 'client_credentials',
        client_id: 'test-client-id',
        client_secret: 'test-secret',
      };

      jest.spyOn(authService, 'validateClient').mockResolvedValue(mockClient);
      jest.spyOn(authService, 'generateToken').mockResolvedValue(mockTokenData);

      const result = await controller.getToken(tokenRequest);

      expect(result.scope).toBe('');
      expect(authService.generateToken).toHaveBeenCalledWith(mockClient, []);
    });

    it('should throw BadRequestException for unsupported grant type', async () => {
      const tokenRequest = {
        grant_type: 'password',
        client_id: 'test-client-id',
        client_secret: 'test-secret',
      };

      await expect(controller.getToken(tokenRequest)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});