import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientsService } from './clients/clients.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private clientsService: ClientsService,
  ) {}

  async validateClient(clientId: string, clientSecret: string): Promise<any> {
    const client = await this.clientsService.findById(clientId);
    
    if (!client) {
      throw new UnauthorizedException('Invalid client credentials');
    }
    
    const isSecretValid = await bcrypt.compare(clientSecret, client.clientSecretHash);
    
    if (!isSecretValid) {
      throw new UnauthorizedException('Invalid client credentials');
    }
    
    if (client.status !== 'active') {
      throw new UnauthorizedException('Client is not active');
    }
    
    return client;
  }

  async generateToken(client: any, scopes: string[] = []): Promise<{ access_token: string; expires_in: number }> {
    // Get the client's allowed scopes based on their plan
    const allowedScopes = await this.clientsService.getClientScopes(client.id);
    
    // Filter requested scopes to only include those the client is allowed to have
    const validScopes = scopes.filter(scope => allowedScopes.includes(scope));
    
    const payload = {
      sub: client.id,
      name: client.name,
      scopes: validScopes,
    };
    
    return {
      access_token: this.jwtService.sign(payload),
      expires_in: parseInt(process.env.JWT_EXPIRATION, 10) || 900, // Default to 15 minutes
    };
  }
}