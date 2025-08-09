import { Controller, Post, Body, HttpCode, HttpStatus, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

class TokenRequestDto {
  grant_type: string;
  client_id: string;
  client_secret: string;
  scope?: string;
}

class TokenResponseDto {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

@ApiTags('Authentication')
@Controller('oauth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get access token using client credentials' })
  @ApiBody({ type: TokenRequestDto })
  @ApiResponse({
    status: 200,
    description: 'The access token has been successfully generated',
    type: TokenResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getToken(@Body() tokenRequest: TokenRequestDto): Promise<TokenResponseDto> {
    // Validate grant type
    if (tokenRequest.grant_type !== 'client_credentials') {
      throw new BadRequestException('Unsupported grant type. Only client_credentials is supported.');
    }

    // Validate client credentials
    const client = await this.authService.validateClient(
      tokenRequest.client_id,
      tokenRequest.client_secret,
    );

    // Parse scopes
    const scopes = tokenRequest.scope ? tokenRequest.scope.split(' ') : [];

    // Generate token
    const tokenData = await this.authService.generateToken(client, scopes);

    return {
      access_token: tokenData.access_token,
      token_type: 'Bearer',
      expires_in: tokenData.expires_in,
      scope: scopes.join(' '),
    };
  }
}