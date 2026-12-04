import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ejercicio } from '../domain/ejercicio';
import {
  EjercicioCatalogoItem,
  EjercicioRepository,
  EjercicioResumenDto,
} from '../domain/ejercicio.repository';
import { NombreEjercicio } from '../domain/nombre-ejercicio.vo';
import { EjercicioOrmEntity } from './ejercicio.orm-entity';
import { GrupoMuscularOrmEntity } from './grupo-muscular.orm-entity';

const ACENTOS_ORIGEN = 'ÁÉÍÓÚÜÀÈÌÒÙÂÊÎÔÛáéíóúüàèìòùâêîôûÑ';
const ACENTOS_DESTINO = 'aeiouuaeiouaeiouaeiouuaeiouaeiouñ';

const ACENTOS_MAP: Record<string, string> = {
  á: 'a',
  é: 'e',
  í: 'i',
  ó: 'o',
  ú: 'u',
  ü: 'u',
  à: 'a',
  è: 'e',
  ì: 'i',
  ò: 'o',
  ù: 'u',
  â: 'a',
  ê: 'e',
  î: 'i',
  ô: 'o',
  û: 'u',
};

function normalizarFiltro(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .replace(/[áéíóúüàèìòùâêîôû]/g, (c) => ACENTOS_MAP[c] ?? c);
}

function escaparPatronLike(texto: string): string {
  return texto.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

@Injectable()
export class TypeOrmEjercicioRepository implements EjercicioRepository {
  constructor(
    @InjectRepository(EjercicioOrmEntity)
    private readonly repo: Repository<EjercicioOrmEntity>,
    @InjectRepository(GrupoMuscularOrmEntity)
    private readonly grupoRepo: Repository<GrupoMuscularOrmEntity>,
  ) {}

  async guardar(ejercicio: Ejercicio): Promise<Ejercicio> {
    const grupo = await this.grupoRepo.findOne({
      where: { id: ejercicio.grupoMuscularId },
    });

    const ormEntity = this.repo.create({
      id: ejercicio.id > 0 ? ejercicio.id : undefined,
      nombre: ejercicio.nombre.valor,
      descripcion: ejercicio.descripcion,
      imagenUrl: ejercicio.imagenUrl,
      grupoMuscular: grupo ?? undefined,
      grupoMuscularId: ejercicio.grupoMuscularId,
    });

    const saved = await this.repo.save(ormEntity);

    return Ejercicio.crear({
      id: saved.id,
      nombre: NombreEjercicio.reconstruir(saved.nombre),
      descripcion: saved.descripcion ?? null,
      grupoMuscularId: saved.grupoMuscularId ?? saved.grupoMuscular.id,
      imagenUrl: saved.imagenUrl,
    });
  }

  async buscarPorId(id: number): Promise<Ejercicio | null> {
    const found = await this.repo.findOne({
      where: { id },
      relations: { grupoMuscular: true },
    });

    if (!found) {
      return null;
    }

    return Ejercicio.crear({
      id: found.id,
      nombre: NombreEjercicio.reconstruir(found.nombre),
      descripcion: found.descripcion ?? null,
      grupoMuscularId: found.grupoMuscularId ?? found.grupoMuscular.id,
      imagenUrl: found.imagenUrl,
    });
  }

  async buscarTodos(): Promise<Ejercicio[]> {
    const entities = await this.repo.find({
      relations: { grupoMuscular: true },
      order: { id: 'ASC' },
    });

    return entities.map((entity) =>
      Ejercicio.crear({
        id: entity.id,
        nombre: NombreEjercicio.reconstruir(entity.nombre),
        descripcion: entity.descripcion ?? null,
        grupoMuscularId: entity.grupoMuscularId ?? entity.grupoMuscular.id,
        imagenUrl: entity.imagenUrl,
      }),
    );
  }

  async buscarCatalogo(
    filtroNombre?: string,
  ): Promise<EjercicioCatalogoItem[]> {
    const qb = this.repo
      .createQueryBuilder('ejercicio')
      .select([
        'ejercicio.id AS id',
        'ejercicio.nombre AS nombre',
        'ejercicio.descripcion AS descripcion',
        'ejercicio.imagen_url AS imagen',
        'ejercicio."grupoMuscularId" AS "grupoMuscularId"',
      ])
      .orderBy('ejercicio.nombre', 'ASC');

    const filtroNormalizado = filtroNombre
      ? normalizarFiltro(filtroNombre)
      : '';

    if (filtroNormalizado.length > 0) {
      qb.where(
        `LOWER(TRANSLATE(ejercicio.nombre, :origen, :destino)) LIKE :patron ESCAPE '\\'`,
        {
          origen: ACENTOS_ORIGEN,
          destino: ACENTOS_DESTINO,
          patron: `%${escaparPatronLike(filtroNormalizado)}%`,
        },
      );
    }

    return qb.getRawMany<EjercicioCatalogoItem>();
  }

  async buscarPorGrupoMuscularId(
    grupoMuscularId: number,
  ): Promise<EjercicioResumenDto[]> {
    return this.repo
      .createQueryBuilder('ejercicio')
      .innerJoin('ejercicio.grupoMuscular', 'grupo')
      .select([
        'ejercicio.id AS id',
        'ejercicio.nombre AS nombre',
        'ejercicio.descripcion AS descripcion',
        'ejercicio.imagen_url AS "imagenUrl"',
      ])
      .where('grupo.id = :grupoId', { grupoId: grupoMuscularId })
      .orderBy('ejercicio.nombre', 'ASC')
      .getRawMany<EjercicioResumenDto>();
  }

  async eliminar(id: number): Promise<void> {
    await this.repo.delete(id);
  }
}
