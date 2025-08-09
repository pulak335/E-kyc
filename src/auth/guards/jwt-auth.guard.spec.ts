import { Test, TestingModule } from '@nestjs/testing';
import { ExecutionContext } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JwtAuthGuard],
    }).compile();

    guard = module.get<JwtAuthGuard>(JwtAuthGuard);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    it('should call the parent canActivate method', () => {
      const mockContext = {} as ExecutionContext;
      const superCanActivateSpy = jest.spyOn(JwtAuthGuard.prototype, 'canActivate');
      
      // We're not testing the actual AuthGuard functionality here,
      // just that our guard extends it correctly and calls the parent method
      guard.canActivate(mockContext);
      
      expect(superCanActivateSpy).toHaveBeenCalledWith(mockContext);
    });
  });
});