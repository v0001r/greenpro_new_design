# Raw Materials Recycled Content - NestJS Transaction + Replace Logic

Use this prompt/code to implement `POST /raw-materials-recycled-content` with **transactional replace behavior** (no duplicate growth on repeated saves).

## Goal

For one `urnNo + vendorId`, treat incoming `units[]` as the full source of truth:

1. Parse multipart `units` JSON
2. Validate rows
3. Start DB transaction
4. Delete existing rows for this URN/vendor
5. Insert only incoming rows
6. Save file metadata if file is present
7. Return inserted rows

---

## Assumptions

- You use NestJS + TypeORM.
- Entity name: `RawMaterialsRecycledContent`.
- DB columns:  
  `urnNo, vendorId, unitName, year, unit1, yeardata1, unit2, yeardata2, yeardata3, recycledContentFile, recycledContentFileName`
- `units` arrives as JSON string in multipart body.
- Uploaded file field name is `recycledContentFile`.

---

## Controller (multipart + file)

```ts
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RawMaterialsRecycledContentService } from './raw-materials-recycled-content.service';

@Controller('raw-materials-recycled-content')
@UseGuards(JwtAuthGuard)
export class RawMaterialsRecycledContentController {
  constructor(
    private readonly service: RawMaterialsRecycledContentService,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('recycledContentFile'))
  async upsertByReplace(
    @Body() body: any,
    @UploadedFile() recycledContentFile?: Express.Multer.File,
  ) {
    return this.service.replaceAllForUrn(body, recycledContentFile);
  }
}
```

---

## Service method (ready to paste)

```ts
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RawMaterialsRecycledContent } from './entities/raw-materials-recycled-content.entity';

type IncomingUnit = {
  unitName: string;
  year: number;
  unit1: number;
  yeardata1: number;
  unit2: number;
  yeardata2: number;
};

@Injectable()
export class RawMaterialsRecycledContentService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(RawMaterialsRecycledContent)
    private readonly recycledRepo: Repository<RawMaterialsRecycledContent>,
  ) {}

  private parseUnits(unitsRaw: unknown): IncomingUnit[] {
    let parsed: unknown = unitsRaw;
    if (typeof unitsRaw === 'string') {
      try {
        parsed = JSON.parse(unitsRaw);
      } catch {
        throw new BadRequestException('Invalid units JSON');
      }
    }

    if (!Array.isArray(parsed)) {
      throw new BadRequestException('units must be an array');
    }

    const units = parsed as IncomingUnit[];
    if (units.length === 0) {
      throw new BadRequestException('units cannot be empty');
    }

    units.forEach((u, idx) => {
      if (!u?.unitName?.trim()) {
        throw new BadRequestException(`units[${idx}].unitName is required`);
      }
      if (!Number.isFinite(Number(u.year))) {
        throw new BadRequestException(`units[${idx}].year must be a number`);
      }
      if (!Number.isFinite(Number(u.unit1))) {
        throw new BadRequestException(`units[${idx}].unit1 must be a number`);
      }
      if (!Number.isFinite(Number(u.yeardata1))) {
        throw new BadRequestException(`units[${idx}].yeardata1 must be a number`);
      }
      if (Number(u.yeardata1) <= 0) {
        throw new BadRequestException(`units[${idx}].yeardata1 must be > 0`);
      }
      if (!Number.isFinite(Number(u.unit2))) {
        throw new BadRequestException(`units[${idx}].unit2 must be a number`);
      }
      if (!Number.isFinite(Number(u.yeardata2))) {
        throw new BadRequestException(`units[${idx}].yeardata2 must be a number`);
      }
    });

    return units;
  }

  async replaceAllForUrn(body: any, recycledContentFile?: Express.Multer.File) {
    const urnNo = String(body?.urnNo || '').trim();
    const vendorId = String(body?.vendorId || '').trim();

    if (!urnNo) throw new BadRequestException('urnNo is required');
    if (!vendorId) throw new BadRequestException('vendorId is required');

    const units = this.parseUnits(body?.units);

    const filePath = recycledContentFile?.path || recycledContentFile?.filename || null;
    const fileName =
      String(body?.recycledContentFileName || '').trim() ||
      recycledContentFile?.originalname ||
      null;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1) Replace behavior: remove all existing rows for this URN/vendor
      await queryRunner.manager.delete(RawMaterialsRecycledContent, {
        urnNo,
        vendorId,
      });

      // 2) Insert only incoming units
      const toInsert = units.map((u) => {
        const y1 = Number(u.yeardata1);
        const y2 = Number(u.yeardata2);
        const y3 = y1 > 0 ? Number(((y2 / y1) * 100).toFixed(2)) : 0;

        return queryRunner.manager.create(RawMaterialsRecycledContent, {
          urnNo,
          vendorId,
          unitName: u.unitName.trim(),
          year: Number(u.year),
          unit1: Number(u.unit1),
          yeardata1: y1,
          unit2: Number(u.unit2),
          yeardata2: y2,
          yeardata3: y3,
          recycledContentFile: filePath,
          recycledContentFileName: fileName,
        });
      });

      await queryRunner.manager.save(RawMaterialsRecycledContent, toInsert);
      await queryRunner.commitTransaction();

      // 3) Return fresh rows
      const saved = await this.recycledRepo.find({
        where: { urnNo, vendorId },
        order: { rawMaterialsRecycledContentId: 'ASC' as const },
      });

      return {
        success: true,
        data: {
          urnNo,
          vendorId,
          units: saved.map((r) => ({
            rawMaterialsRecycledContentId: r.rawMaterialsRecycledContentId,
            unitName: r.unitName,
            year: r.year,
            unit1: r.unit1,
            yeardata1: r.yeardata1,
            unit2: r.unit2,
            yeardata2: r.yeardata2,
            yeardata3: r.yeardata3,
          })),
        },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        (error as Error)?.message || 'Failed to save recycled content',
      );
    } finally {
      await queryRunner.release();
    }
  }
}
```

---

## Critical note to avoid "2 rows became 12 rows"

Do **not** wrap this insert in any outer loop over:

- products under same URN
- plants under same URN
- categories under same URN

This method must run **once per API request**, and insert exactly `units.length` rows after delete.

