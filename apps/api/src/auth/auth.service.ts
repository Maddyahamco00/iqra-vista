import { BadRequestException, Injectable, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return null;
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      language: user.language,
      createdAt: user.createdAt,
    };
  }

  async login(user: any) {
    const payload = { sub: user.id, email: user.email, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user,
    };
  }

  async register(
    email: string,
    password: string,
    name: string,
    accountType: 'STUDENT' | 'PARENT' = 'STUDENT',
  ) {
    if (accountType !== 'STUDENT' && accountType !== 'PARENT') {
      throw new BadRequestException('Public registration supports student or parent accounts only.');
    }

    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('An account with this email already exists. Please log in or use a different email.');
    }

    const hashed = await bcrypt.hash(password, 12);
    const role = accountType === 'PARENT' ? UserRole.PARENT : UserRole.STUDENT;
    const user = await this.prisma.user.create({
      data: { email, password: hashed, name, role },
    });
    if (role === UserRole.STUDENT) {
      await this.prisma.student.create({ data: { userId: user.id } });
    } else {
      await this.prisma.parent.create({ data: { userId: user.id } });
    }
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatar: user.avatar,
      language: user.language,
      createdAt: user.createdAt,
    };
  }

  async refresh(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };
    return {
      access_token: this.jwtService.sign(payload),
      user: { id: userId, email, role },
    };
  }

  async getProfile(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        language: true,
        createdAt: true,
        student: {
          select: {
            id: true,
            age: true,
            currentLevel: true,
            learningGoal: true,
            preferredTime: true,
            createdAt: true,
            progress: {
              orderBy: { createdAt: 'desc' },
              take: 20,
              select: { category: true, score: true, createdAt: true },
            },
            assessments: {
              orderBy: { createdAt: 'desc' },
              take: 10,
              select: { type: true, levelAssigned: true, score: true, createdAt: true },
            },
          },
        },
        parent: {
          select: {
            id: true,
            children: {
              select: {
                id: true,
                age: true,
                currentLevel: true,
                user: { select: { name: true } },
              },
            },
          },
        },
      },
    });
  }
}
