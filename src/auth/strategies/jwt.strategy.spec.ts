import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy } from './jwt.strategy';
import { ClientsService } from '../clients/clients.service';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let clientsService: ClientsService;

  const mockClient = {
    id: 'test-client-id',
    name: 'Test Client',
    status: 'active',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('test-secret'),
          },
        },
        {
          provide: ClientsService,
          useValue: {
            findById: jest.fn(),
          },
        },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
    clientsService = module.get<ClientsService>(ClientsService);
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  describe('validate', () => {
    it('should return client info and scopes for valid payload', async () => {
      const payload = {
        sub: 'test-client-id',
        scopes: ['kyc:submit', 'kyc:read'],
      };

      jest.spyOn(clientsService, 'findById').mockResolvedValue(mockClient);

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        clientId: 'test-client-id',
        scopes: ['kyc:submit', 'kyc:read'],
      });

      expect(clientsService.findById).toHaveBeenCalledWith('test-client-id');
    });

    it('should throw UnauthorizedException when client is not found', async () => {
      const payload = {
        sub: 'invalid-client-id',
        scopes: ['kyc:submit'],
      };

      jest.spyOn(clientsService, 'findById').mockResolvedValue(null);

      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException when client is not active', async () => {
      const payload = {
        sub: 'test-client-id',
        scopes: ['kyc:submit'],
      };

      const inactiveClient = { ...mockClient, status: 'inactive' };
      jest.spyOn(clientsService, 'findById').mockResolvedValue(inactiveClient);

      await expect(strategy.validate(payload)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});