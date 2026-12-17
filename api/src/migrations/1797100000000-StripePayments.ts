import { MigrationInterface, QueryRunner } from 'typeorm';

export class StripePayments1797100000000 implements MigrationInterface {
  name = 'StripePayments1797100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "reservations" ADD "stripe_session_id" character varying(255), ADD "stripe_payment_intent_id" character varying(255), ADD "paid_at" TIMESTAMP WITH TIME ZONE, ADD "hold_expires_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_reservations_stripe_session" ON "reservations" ("stripe_session_id") WHERE "stripe_session_id" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_reservations_stripe_session"`);
    await queryRunner.query(
      `ALTER TABLE "reservations" DROP COLUMN "hold_expires_at", DROP COLUMN "paid_at", DROP COLUMN "stripe_payment_intent_id", DROP COLUMN "stripe_session_id"`,
    );
  }
}
