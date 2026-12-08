import { Test, TestingModule } from '@nestjs/testing';
import { PersonaService } from './persona.service';
import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;

  let repo: {
    create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
    save: jest.Mock<(p: Persona) => Promise<Persona>>;
    find: jest.Mock<() => Promise<Persona[]>>;
    findOneBy: jest.Mock<(id: { id_persona: string }) => Promise<Persona | null>>;
    remove: jest.Mock<(p: Persona) => Promise<Persona>>;
  };

  const ejemplo = (): Persona => ({
    id_persona: '55e5f5e5-5e5e-5e5e-5e5e-5e5e5e5e5e5e',
    nombres: 'Christian',
    apellidos: 'Bonifaz',
    identificacion: '1234567890',
    correo: 'christian.bonifaz@example.com',
    telefono: '1234567890',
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
      providers: [PersonaService, { provide: getRepositoryToken(Persona), useValue: repo }],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  // Patrón AAA: Arrange (Preparar), Act (Ejecutar), Assert (Verificar)

  it('C01: crea y guarda una persona', async () => {
    // Arrange
    const persona: Persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
      telefono: persona.telefono ?? undefined,
    };
    repo.create.mockReturnValue(persona);
    repo.save.mockResolvedValue(persona);

    // Act
    const result = await service.create(dto);

    // Assert
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
    expect(result).toEqual(persona);
  });

  it('C02: propaga el error cuando falla el guardado al crear', async () => {
    // Arrange
    const persona: Persona = ejemplo();
    const dto: CreatePersonaDto = {
      nombres: persona.nombres,
      apellidos: persona.apellidos,
      identificacion: persona.identificacion,
      correo: persona.correo,
      telefono: persona.telefono ?? undefined,
    };
    repo.create.mockReturnValue(persona);
    repo.save.mockRejectedValue(new Error('Identificación duplicada'));

    // Act
    const accion = service.create(dto);

    // Assert
    await expect(accion).rejects.toThrow('Identificación duplicada');
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(persona);
  });

  it('C03: retorna la lista de personas registradas', async () => {
    // Arrange
    const personas: Persona[] = [ejemplo()];
    repo.find.mockResolvedValue(personas);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(result).toEqual(personas);
  });

  it('C04: retorna una lista vacía cuando no existen personas', async () => {
    // Arrange
    repo.find.mockResolvedValue([]);

    // Act
    const result = await service.findAll();

    // Assert
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(result).toEqual([]);
  });

  it('C05: retorna una persona cuando el UUID existe', async () => {
    // Arrange
    const persona: Persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);

    // Act
    const result = await service.findOne(persona.id_persona);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: persona.id_persona });
    expect(result).toEqual(persona);
  });

  it('C06: rechazo de id que no existe', async () => {
    // Arrange
    const id = ejemplo().id_persona;
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.findOne(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
  });

  it('C07: actualiza parcialmente una persona existente', async () => {
    // Arrange
    const persona: Persona = ejemplo();
    const updateDto: UpdatePersonaDto = { nombres: 'Mateo', telefono: '0999999999' };
    const actualizada: Persona = { ...persona, ...updateDto };
    repo.findOneBy.mockResolvedValue(persona);
    repo.save.mockResolvedValue(actualizada);

    // Act
    const result = await service.update(persona.id_persona, updateDto);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: persona.id_persona });
    expect(repo.save).toHaveBeenCalledWith(actualizada);
    expect(result).toEqual(actualizada);
  });

  it('C08: lanza NotFoundException al actualizar un UUID inexistente', async () => {
    // Arrange
    const id = ejemplo().id_persona;
    const updateDto: UpdatePersonaDto = { nombres: 'Mateo' };
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.update(id, updateDto);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    // Arrange
    const persona: Persona = ejemplo();
    repo.findOneBy.mockResolvedValue(persona);
    repo.remove.mockResolvedValue(persona);

    // Act
    const result = await service.remove(persona.id_persona);

    // Assert
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: persona.id_persona });
    expect(repo.remove).toHaveBeenCalledWith(persona);
    expect(result).toBeUndefined();
  });

  it('C10: lanza NotFoundException al eliminar un UUID inexistente', async () => {
    // Arrange
    const id = ejemplo().id_persona;
    repo.findOneBy.mockResolvedValue(null);

    // Act
    const accion = service.remove(id);

    // Assert
    await expect(accion).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: id });
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
