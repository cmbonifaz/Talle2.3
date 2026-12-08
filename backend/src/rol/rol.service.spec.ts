import { Test, TestingModule } from '@nestjs/testing';
import { RolService } from './rol.service';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Rol } from './entities/rol.entity';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';

describe('RolService', () => {
  let service: RolService;

  let repo: {
    create: jest.Mock<(dto: CreateRolDto) => Rol>;
    save: jest.Mock<(r: Rol) => Promise<Rol>>;
    find: jest.Mock<() => Promise<Rol[]>>;
    findOneBy: jest.Mock<(id: { id_rol: string }) => Promise<Rol | null>>;
    remove: jest.Mock<(r: Rol) => Promise<Rol>>;
  };

  const ejemplo = (): Rol => ({
    id_rol: '550e8400-e29b-41d4-a716-446655440000',
    nombre: 'Administrador',
    descripcion: 'Acceso total al sistema',
    estado: true,
  });

  beforeEach(async () => {
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [RolService, { provide: getRepositoryToken(Rol), useValue: repo }],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  // Patrón AAA: Arrange (Preparar), Act (Ejecutar), Assert (Verificar)

  it('C01: crea y guarda un rol', async () => {
    // Arrange
    const rol: Rol = ejemplo();
    const dto: CreateRolDto = {
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? undefined,
      estado: rol.estado,
    };
    repo.create.mockReturnValue(rol);
    repo.save.mockResolvedValue(rol);

    // Act
    const result = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
    expect(result).toEqual(rol);
  });

  it('C02: propaga el error cuando falla el guardado al crear', async () => {
    // Arrange
    const rol: Rol = ejemplo();
    const dto: CreateRolDto = {
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? undefined,
      estado: rol.estado,
    };
    repo.create.mockReturnValue(rol);
    repo.save.mockRejectedValue(new Error('Nombre de rol duplicado'));

    // Act
    const accion = service.create(dto);

    // Assert
    await expect(accion).rejects.toThrow('Nombre de rol duplicado');
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(rol);
  });

  it('C03: retorna la lista de roles registrados', async () => {
    // Arrange
    const roles: Rol[] = [ejemplo()];
    repo.find.mockResolvedValue(roles);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(result).toEqual(roles);
  });

  it('C04: retorna una lista vacía cuando no existen roles', async () => {
    // Arrange
    repo.find.mockResolvedValue([]);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(result).toEqual([]);
  });

  it('C05: retorna un rol cuando el UUID existe', async () => {
    // Arrange
    const rol: Rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);

    // Act
    const result = await service.findOne(rol.id_rol);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(result).toEqual(rol);
  });

  it('C06: rechazo de id que no existe', async () => {
    // Arrange
    const id = ejemplo().id_rol;
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.findOne(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
  });

  it('C07: actualiza parcialmente un rol existente', async () => {
    // Arrange
    const rol: Rol = ejemplo();
    const updateDto: UpdateRolDto = {
      descripcion: 'Gestión de catálogo y préstamos',
      estado: false,
    };
    const actualizado: Rol = { ...rol, ...updateDto };
    repo.findOneBy.mockResolvedValue(rol);
    repo.save.mockResolvedValue(actualizado);

    // Act
    const result = await service.update(rol.id_rol, updateDto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.save).toHaveBeenCalledWith(actualizado);
    expect(result).toEqual(actualizado);
  });

  it('C08: lanza NotFoundException al actualizar un UUID inexistente', async () => {
    // Arrange
    const id = ejemplo().id_rol;
    const updateDto: UpdateRolDto = { descripcion: 'Gestión de catálogo' };
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.update(id, updateDto);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina un rol existente', async () => {
    // Arrange
    const rol: Rol = ejemplo();
    repo.findOneBy.mockResolvedValue(rol);
    repo.remove.mockResolvedValue(rol);

    // Act
    const result = await service.remove(rol.id_rol);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: rol.id_rol });
    expect(repo.remove).toHaveBeenCalledWith(rol);
    expect(result).toBeUndefined();
  });

  it('C10: lanza NotFoundException al eliminar un UUID inexistente', async () => {
    // Arrange
    const id = ejemplo().id_rol;
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.remove(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: id });
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
