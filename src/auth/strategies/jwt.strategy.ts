import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { ClientsService } from '../clients/clients.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private clientsService: ClientsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    const { sub: clientId, scopes } = payload;
    
    // Verify the client exists and is active
    const client = await this.clientsService.findById(clientId);
    
    if (!client || client.status !== 'active') {
      throw new UnauthorizedException('Invalid or inactive client');
    }
    
    // Return the client info and scopes for use in guards
    return {
      clientId,
      scopes,
    };
  }
}