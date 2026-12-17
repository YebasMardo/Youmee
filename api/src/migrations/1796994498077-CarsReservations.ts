import { MigrationInterface, QueryRunner } from 'typeorm';

export class CarsReservations1796994498077 implements MigrationInterface {
  name = 'CarsReservations1796994498077';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "cars" ("id" SERIAL NOT NULL, "make" character varying(255) NOT NULL, "model" character varying(255) NOT NULL, "slug" character varying(255) NOT NULL, "category" character varying(20) NOT NULL, "description" text, "price_per_day" numeric(10,2) NOT NULL, "price_per_hour" numeric(10,2) NOT NULL, "price_per_day_with_driver" numeric(10,2), "transmission" character varying(50) NOT NULL, "fuel_type" character varying(50) NOT NULL, "mileage" integer, "year" integer NOT NULL, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fc218aa84e79b477d55322271b6" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_2eee723642eba3233b6fdd90ff" ON "cars"  ("slug") `,
    );
    await queryRunner.query(
      `CREATE TABLE "car_images" ("id" SERIAL NOT NULL, "car_id" integer NOT NULL, "filename" character varying(255) NOT NULL, "position" integer NOT NULL DEFAULT '0', "is_primary" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_f7870496c0b0f5a8894cab2bde3" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b656953875307b25131f0d9af9" ON "car_images"  ("car_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "reservations" ("id" SERIAL NOT NULL, "car_id" integer NOT NULL, "user_id" integer NOT NULL, "start_at" TIMESTAMP WITH TIME ZONE NOT NULL, "end_at" TIMESTAMP WITH TIME ZONE NOT NULL, "with_driver" boolean NOT NULL DEFAULT false, "rate_type" character varying(10) NOT NULL, "delivery_location" character varying(255) NOT NULL, "notes" text, "unit_price" numeric(10,2) NOT NULL, "total_price" numeric(12,2) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'PENDING', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_da95cef71b617ac35dc5bcda243" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4af5055a871c46d011345a255a" ON "reservations"  ("user_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_1085c76a5313c2e6aec6561539" ON "reservations"  ("car_id", "start_at", "end_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "car_images" ADD CONSTRAINT "FK_b656953875307b25131f0d9af94" FOREIGN KEY ("car_id") REFERENCES "cars"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD CONSTRAINT "FK_678ef344812304c85332f36cb7d" FOREIGN KEY ("car_id") REFERENCES "cars"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD CONSTRAINT "FK_4af5055a871c46d011345a255a6" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP CONSTRAINT "FK_4af5055a871c46d011345a255a6"`,
    );
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP CONSTRAINT "FK_678ef344812304c85332f36cb7d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "car_images" DROP CONSTRAINT "FK_b656953875307b25131f0d9af94"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_1085c76a5313c2e6aec6561539"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4af5055a871c46d011345a255a"`,
    );
    await queryRunner.query(`DROP TABLE "reservations"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b656953875307b25131f0d9af9"`,
    );
    await queryRunner.query(`DROP TABLE "car_images"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_2eee723642eba3233b6fdd90ff"`,
    );
    await queryRunner.query(`DROP TABLE "cars"`);
  }
}
