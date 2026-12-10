import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../database/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException } from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;

  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    student: {
      create: jest.fn(),
    },
    parent: {
      create: jest.fn(),
    },
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  it('should throw ConflictException if user email already exists', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ id: '1', email: 'duplicate@test.com' });

    await expect(
      service.register('duplicate@test.com', 'TestPass123', 'Duplicate Test')
    ).rejects.toThrow(
      new ConflictException('An account with this email already exists. Please log in or use a different email.')
    );

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'duplicate@test.com' },
    });
    expect(mockPrisma.user.create).not.toHaveBeenCalled();
  });

  it('creates public student accounts with the server-assigned student role', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({
      id: 'student-id',
      email: 'student@test.com',
      password: 'hashed',
      name: 'Student',
      role: 'STUDENT',
    });
    mockPrisma.student.create.mockResolvedValue({});

    const result = await service.register('student@test.com', 'TestPass123', 'Student');

    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ role: 'STUDENT' }),
    });
    expect(mockPrisma.student.create).toHaveBeenCalledWith({
      data: { userId: 'student-id' },
    });
    expect(result).not.toHaveProperty('password');
  });

  it('supports public parent signup without allowing caller-selected roles', async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.user.create.mockResolvedValue({
      id: 'parent-id',
      email: 'parent@test.com',
      password: 'hashed',
      name: 'Parent',
      role: 'PARENT',
    });
    mockPrisma.parent.create.mockResolvedValue({});

    await service.register('parent@test.com', 'TestPass123', 'Parent', 'PARENT');

    expect(mockPrisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ role: 'PARENT' }),
    });
    expect(mockPrisma.parent.create).toHaveBeenCalledWith({
      data: { userId: 'parent-id' },
    });
    expect(mockPrisma.user.create.mock.calls[0][0].data.role).not.toBe('ADMIN');
  });

  it('rejects privileged or unsupported account types even when called directly', async () => {
    await expect(
      service.register('admin@test.com', 'TestPass123', 'Admin', 'ADMIN' as never),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.user.create).not.toHaveBeenCalled();
  });

  it('selects a minimized profile without returning the password hash', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'student-id',
      email: 'student@test.com',
      name: 'Student',
      role: 'STUDENT',
      student: null,
      parent: null,
    });

    await service.getProfile('student-id');

    expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.not.objectContaining({ password: true }),
      }),
    );
  });
});
