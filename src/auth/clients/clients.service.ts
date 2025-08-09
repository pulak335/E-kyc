import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './entities/client.entity';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client)
    private clientsRepository: Repository<Client>,
  ) {}

  async create(createClientDto: CreateClientDto): Promise<Client> {
    const { clientSecret, ...clientData } = createClientDto;
    
    // Hash the client secret
    const clientSecretHash = await bcrypt.hash(clientSecret, 10);
    
    // Create new client
    const client = this.clientsRepository.create({
      ...clientData,
      clientSecretHash,
    });
    
    return this.clientsRepository.save(client);
  }

  async findAll(): Promise<Client[]> {
    return this.clientsRepository.find();
  }

  async findById(id: string): Promise<Client> {
    const client = await this.clientsRepository.findOne({ where: { id } });
    
    if (!client) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }
    
    return client;
  }

  async update(id: string, updateClientDto: UpdateClientDto): Promise<Client> {
    const client = await this.findById(id);
    
    // If client secret is provided, hash it
    if (updateClientDto.clientSecret) {
      client.clientSecretHash = await bcrypt.hash(updateClientDto.clientSecret, 10);
      delete updateClientDto.clientSecret;
    }
    
    // Update other fields
    Object.assign(client, updateClientDto);
    
    return this.clientsRepository.save(client);
  }

  async remove(id: string): Promise<void> {
    const result = await this.clientsRepository.delete(id);
    
    if (result.affected === 0) {
      throw new NotFoundException(`Client with ID ${id} not found`);
    }
  }

  async getClientScopes(clientId: string): Promise<string[]> {
    const client = await this.findById(clientId);
    
    // In a real implementation, you would determine scopes based on the client's plan
    // For now, we'll return a basic set of scopes
    const basicScopes = ['kyc:submit', 'kyc:read'];
    
    // Add more scopes based on plan
    if (client.planId === 'business' || client.planId === 'enterprise') {
      return [...basicScopes, 'webhook:subscribe', 'webhook:manage'];
    }
    
    return basicScopes;
  }
}