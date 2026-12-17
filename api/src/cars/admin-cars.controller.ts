import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../auth/decorators/auth.decorators';
import {
  CarImagesService,
  MAX_IMAGE_BYTES,
  MAX_IMAGES_PER_CAR,
} from './car-images.service';
import { CarsService } from './cars.service';
import {
  CreateCarDto,
  ListCarsDto,
  ReorderImagesDto,
  UpdateCarDto,
} from './dto/car.dto';

/** Back-office: every route needs a permission. */
@ApiTags('admin / cars')
@ApiBearerAuth()
@Controller('admin/cars')
export class AdminCarsController {
  constructor(
    private readonly cars: CarsService,
    private readonly images: CarImagesService,
  ) {}

  @RequirePermissions('cars:read-all')
  @Get()
  list(@Query() filters: ListCarsDto) {
    return this.cars.list(filters, { includeInactive: true });
  }

  @RequirePermissions('cars:read-all')
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.cars.findById(id);
  }

  @RequirePermissions('cars:create')
  @Post()
  create(@Body() dto: CreateCarDto) {
    return this.cars.create(dto);
  }

  @RequirePermissions('cars:update')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCarDto) {
    return this.cars.update(id, dto);
  }

  @RequirePermissions('cars:delete')
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.cars.remove(id);
  }

  // ---- images -------------------------------------------------------

  @RequirePermissions('cars:update')
  @Post(':id/images')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', MAX_IMAGES_PER_CAR, {
      limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_IMAGES_PER_CAR },
    }),
  )
  addImages(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.images.add(id, files);
  }

  @RequirePermissions('cars:update')
  @Put(':id/images/order')
  reorderImages(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReorderImagesDto,
  ) {
    return this.images.reorder(id, dto.imageIds);
  }

  @RequirePermissions('cars:update')
  @Patch(':id/images/:imageId/primary')
  setPrimary(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
  ) {
    return this.images.setPrimary(id, imageId);
  }

  @RequirePermissions('cars:update')
  @Delete(':id/images/:imageId')
  removeImage(
    @Param('id', ParseIntPipe) id: number,
    @Param('imageId', ParseIntPipe) imageId: number,
  ) {
    return this.images.remove(id, imageId);
  }
}
