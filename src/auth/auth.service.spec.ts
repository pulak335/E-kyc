import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ClientsService } from './clients/clients.service';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let clientsService: ClientsService;
  let jwtService: JwtService;

  const mockClient = {
    id: 'test-client-id',
    name: 'Test Client',
    clientSecretHash: 'hashed-secret',
    status: 'active',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: ClientsService,
          useValue: {
            findById: jest.fn(),
            getClientScopes: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    clientsService = module.get<ClientsService>(ClientsService);
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateClient', () => {
    it('should return client when credentials are valid', async () => {
      jest.spyOn(clientsService, 'findById').mockResolvedValue(mockClient);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateClient('test-client-id', 'correct-secret');
      
      expect(result).toEqual(mockClient);
      expect(clientsService.findById).toHaveBeenCalledWith('test-client-id');
      expect(bcrypt.compare).toHaveBeenCalledWith('correct-secret', 'hashed-secret');
    });

    it('should throw UnauthorizedException when client is not found', async () => {
      jest.spyOn(clientsService, 'findById').mockResolvedValue(null);

      await expect(service.validateClient('invalid-id', 'any-secret'))
        .rejects
        .toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when secret is invalid', async () => {
      jest.spyOn(clientsService, 'findById').mockResolvedValue(mockClient);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.validateClient('test-client-id', 'wrong-secret'))
        .rejects
        .toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException when client is not active', async () => {
      const inactiveClient = { ...mockClient, status: 'inactive' };
      jest.spyOn(clientsService, 'findById').mockResolvedValue(inactiveClient);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.validateClient('test-client-id', 'correct-secret'))
        .rejects
        .toThrow(UnauthorizedException);
    });
  });

  describe('generateToken', () => {
    it('should generate token with valid scopes', async () => {
      const allowedScopes = ['kyc:submit', 'kyc:read'];
      const requestedScopes = ['kyc:submit', 'kyc:read', 'admin'];
      const expectedScopes = ['kyc:submit', 'kyc:read'];
      
      jest.spyOn(clientsService, 'getClientScopes').mockResolvedValue(allowedScopes);
      jest.spyOn(jwtService, 'sign').mockReturnValue('test-token');
      
      process.env.JWT_EXPIRATION = '900';

      const result = await service.generateToken(mockClient, requestedScopes);
      
      expect(result).toEqual({
        access_token: 'test-token',
        expires_in: 900,
      });
      
      expect(clientsService.getClientScopes).toHaveBeenCalledWith(mockClient.id);
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockClient.id,
        name: mockClient.name,
        scopes: expectedScopes,
      });
    });

    it('should use default expiration when not set in env', async () => {
      jest.spyOn(clientsService, 'getClientScopes').mockResolvedValue([]);
      jest.spyOn(jwtService, 'sign').mockReturnValue('test-token');
      
      delete process.env.JWT_EXPIRATION;

      const result = await service.generateToken(mockClient);
      
      expect(result.expires_in).toBe(900); // Default value
    });
  });
});