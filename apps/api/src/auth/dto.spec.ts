import { validate } from "class-validator";
import { plainToInstance } from "class-transformer";
import { RegisterDto } from "./dto";

describe("RegisterDto Password Validation", () => {
  it("should fail when password is less than 8 characters", async () => {
    const dto = plainToInstance(RegisterDto, {
      email: "test@example.com",
      password: "123",
      name: "Test",
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const passwordError = errors.find((e) => e.property === "password");
    expect(passwordError).toBeDefined();
    expect(passwordError?.constraints).toHaveProperty("minLength");
  });

  it("should fail when password has no uppercase letter", async () => {
    const dto = plainToInstance(RegisterDto, {
      email: "test@example.com",
      password: "password123",
      name: "Test",
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const passwordError = errors.find((e) => e.property === "password");
    expect(passwordError).toBeDefined();
    expect(passwordError?.constraints?.matches).toBe(
      "Password must contain at least 1 uppercase letter",
    );
  });

  it("should fail when password has no number", async () => {
    const dto = plainToInstance(RegisterDto, {
      email: "test@example.com",
      password: "PasswordNoNumber",
      name: "Test",
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const passwordError = errors.find((e) => e.property === "password");
    expect(passwordError).toBeDefined();
    expect(passwordError?.constraints?.matches).toBe(
      "Password must contain at least 1 number",
    );
  });

  it("should pass when password meets all criteria", async () => {
    const dto = plainToInstance(RegisterDto, {
      email: "test@example.com",
      password: "StrongPass123",
      name: "Test",
    });
    const errors = await validate(dto);
    const passwordError = errors.find((e) => e.property === "password");
    expect(passwordError).toBeUndefined();
  });

  it('accepts only student and parent public account types', async () => {
    const studentDto = plainToInstance(RegisterDto, {
      email: 'student@example.com',
      password: 'StrongPass123',
      name: 'Student',
      accountType: 'STUDENT',
    });
    const parentDto = plainToInstance(RegisterDto, {
      email: 'parent@example.com',
      password: 'StrongPass123',
      name: 'Parent',
      accountType: 'PARENT',
    });
    const adminDto = plainToInstance(RegisterDto, {
      email: 'admin@example.com',
      password: 'StrongPass123',
      name: 'Admin',
      accountType: 'ADMIN',
    });

    await expect(validate(studentDto)).resolves.toHaveLength(0);
    await expect(validate(parentDto)).resolves.toHaveLength(0);
    expect(await validate(adminDto)).toEqual(
      expect.arrayContaining([expect.objectContaining({ property: 'accountType' })]),
    );
  });

  it('does not expose a public role field', async () => {
    const dto = plainToInstance(RegisterDto, {
      email: 'admin@example.com',
      password: 'StrongPass123',
      name: 'Admin',
      role: 'ADMIN',
    });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ property: 'role' })]),
    );
  });
});
