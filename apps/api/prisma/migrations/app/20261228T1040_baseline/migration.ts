#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/e8902b5ef848cccccb1579937d239188a33854c245a80f5f5c8e92a88686f53a/contract';
import endContract from '../../snapshots/e8902b5ef848cccccb1579937d239188a33854c245a80f5f5c8e92a88686f53a/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'FestivalTaskCategory',
        members: ['BAR', 'MANUTENTION', 'RELOU', 'STATIQUE', 'FUN', 'COLLAGE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'assignment_preference',
        members: ['NO_PREF', 'STACKED', 'FRAGMENTED', 'NO_REST'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'contribution_type',
        members: ['MEMBER', 'DONATOR'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'electricity_connection',
        members: [
          'PC16_Prise_classique',
          'P17_16A_MONO',
          'P17_16A_TRI',
          'P17_16A_TETRA',
          'P17_32A_MONO',
          'P17_32A_TRI',
          'P17_32A_TETRA',
          'P17_63A_MONO',
          'P17_63A_TRI',
          'P17_63A_TETRA',
          'P17_125A_TETRA',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_activity_event',
        members: [
          'CREATED',
          'READY_TO_REVIEW',
          'APPROVED',
          'REJECTED',
          'COMMENTED',
          'RESET_REVIEW',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_activity_review_status',
        members: ['REVIEWING', 'APPROVED', 'REJECTED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_activity_reviewer',
        members: ['humain', 'signa', 'secu', 'matos', 'elec', 'barrieres', 'communication'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_activity_status',
        members: ['DRAFT', 'IN_REVIEW', 'VALIDATED', 'REFUSED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_task_event',
        members: [
          'CREATED',
          'COMMENTED',
          'READY_TO_REVIEW',
          'REJECTED',
          'APPROVED',
          'RESET_REVIEW',
          'ASSIGNMENT_STARTED',
          'FORCED_UPDATE',
        ],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_task_review_status',
        members: ['REVIEWING', 'NOT_ASKING_TO_REVIEW', 'REJECTED', 'APPROVED', 'WILL_NOT_REVIEW'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_task_reviewer',
        members: ['humain', 'matos', 'elec'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'festival_task_status',
        members: ['DRAFT', 'IN_REVIEW', 'REFUSED', 'VALIDATED', 'READY_TO_ASSIGN'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'membership',
        members: ['VOLUNTEER', 'STAFF'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'signage_type',
        members: ['BACHE', 'PANNEAU', 'AFFICHE'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'transaction_type',
        members: [
          'DEPOSIT',
          'TRANSFER',
          'BARREL',
          'PROVISIONS',
          'SHARED_MEAL',
          'INITIALIZATION',
          'EXTERNAL_EVENT',
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignee',
        columns: [
          col('assignment_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('festival_task_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mobilization_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('team_code', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['user_id', 'assignment_id', 'mobilization_id', 'festival_task_id']),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assignment',
        columns: [
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('festival_task_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mobilization_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id', 'mobilization_id', 'festival_task_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'barrel',
        columns: [
          col('drink', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('opened_on', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('price', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['slug'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'borrow',
        columns: [
          col('available_on', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lender', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('unavailable_on', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'borrow_gear_request',
        columns: [
          col('borrow_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('gear_slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['borrow_id', 'gear_slug'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'break_period',
        columns: [
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('name', 'text', {
            notNull: true,
            default: lit('Pause'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('volunteer_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'catalog_category',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('owner_code', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('parent', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('path', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'catalog_gear',
        columns: [
          col('category_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_consumable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_ponctual_usage', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'catalog_signage',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('image', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('slug', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('type', '"signage_type"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'signage_type' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'charisma_event_participation',
        columns: [
          col('charisma', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('event_date', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('participant_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['participant_id', 'slug', 'event_date'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'charisma_period',
        columns: [
          col('charisma', 'int4', {
            notNull: true,
            default: lit(5),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'configuration',
        columns: [
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('value', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [primaryKey(['key'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'contractor',
        columns: [
          col('comment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('company', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('email', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('first_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('last_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('phone_number', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'contribution',
        columns: [
          col('adherent_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('edition', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('expiration_date', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('payment_date', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('type', '"contribution_type"', {
            notNull: true,
            default: lit('MEMBER'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'contribution_type' } },
          }),
        ],
        constraints: [primaryKey(['adherent_id', 'edition'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity',
        columns: [
          col('adherent_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('categories', 'text[]', { codecRef: { codecId: 'pg/text@1', many: true } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('free_pass', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_deleted', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('is_flagship', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('location_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('photo_link', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('special_need', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', '"festival_activity_status"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'festival_activity_status' },
            },
          }),
          col('team_code', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('to_publish', 'bool', { notNull: true, codecRef: { codecId: 'pg/bool@1' } }),
          col('water', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_electricity_supply',
        columns: [
          col('comment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('connection', '"electricity_connection"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'electricity_connection' } },
          }),
          col('count', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('device', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('festival_supply_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('power', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['festival_supply_id', 'id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_feedback',
        columns: [
          col('author_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('published_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['fa_id', 'author_id', 'published_at'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_history',
        columns: [
          col('at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('context', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('event', '"festival_activity_event"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'festival_activity_event' } },
          }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('instigatorId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('snapshot', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_inquiry_request',
        columns: [
          col('drive', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['slug', 'fa_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_review',
        columns: [
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', '"festival_activity_review_status"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'festival_activity_review_status' },
            },
          }),
          col('team', '"festival_activity_reviewer"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'festival_activity_reviewer' },
            },
          }),
        ],
        constraints: [primaryKey(['fa_id', 'team'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_signage',
        columns: [
          col('catalogItemId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('comment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('size', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('text', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', '"signage_type"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'signage_type' } },
          }),
        ],
        constraints: [primaryKey(['fa_id', 'id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_time_window_general',
        columns: [
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['fa_id', 'id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_activity_time_window_inquiry',
        columns: [
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('fa_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['fa_id', 'id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task',
        columns: [
          col('administrator_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('appointment_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('category', '"FestivalTaskCategory"', {
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'FestivalTaskCategory' } },
          }),
          col('festival_activity_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('global_instruction', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('in_charge_instruction', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('is_deleted', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('reviewer_id', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('status', '"festival_task_status"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'festival_task_status' } },
          }),
          col('team_code', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('top_priority', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_contact',
        columns: [
          col('contact_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('festival_task_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['contact_id', 'festival_task_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_feedback',
        columns: [
          col('author_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('published_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['ft_id', 'author_id', 'published_at'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_history',
        columns: [
          col('at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('context', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('event', '"festival_task_event"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'festival_task_event' } },
          }),
          col('ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('instigator_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('snapshot', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_in_charge_volunteer',
        columns: [
          col('festival_task_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('volunteer_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['volunteer_id', 'festival_task_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_inquiry_request',
        columns: [
          col('drive', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('slug', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['slug', 'ft_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_mobilization',
        columns: [
          col('duration_split_in_hour', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['ft_id', 'id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_mobilization_team',
        columns: [
          col('count', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mobilization_ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mobilization_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('team_code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['team_code', 'mobilization_id', 'mobilization_ft_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_mobilization_volunteer',
        columns: [
          col('mobilization_ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('mobilization_id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('volunteer_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['volunteer_id', 'mobilization_id', 'mobilization_ft_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'festival_task_review',
        columns: [
          col('ft_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', '"festival_task_review_status"', {
            notNull: true,
            codecRef: {
              codecId: 'pg/enum@1',
              typeParams: { typeName: 'festival_task_review_status' },
            },
          }),
          col('team', '"festival_task_reviewer"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'festival_task_reviewer' } },
          }),
        ],
        constraints: [primaryKey(['ft_id', 'team'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'friend',
        columns: [
          col('friend_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('requestor_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['requestor_id', 'friend_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_record',
        columns: [
          col('comment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('gear_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('storage', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'membership_application',
        columns: [
          col('candidated_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('edition', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_rejected', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('membership', '"membership"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'membership' } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'edition', 'membership'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'overclic_score',
        columns: [
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('score', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'permission',
        columns: [
          col('description', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'preference',
        columns: [
          col('assignment', '"assignment_preference"', {
            notNull: true,
            default: lit('NO_PREF'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'assignment_preference' } },
          }),
          col('favorite_pages', 'character varying(50)[]', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 }, many: true },
          }),
          col('paper_planning', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'shared_meal',
        columns: [
          col('amount', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('are_multiple_shotguns_allowed', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('are_shotguns_open', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('chef_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('closed_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('date', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('menu', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'shotgun',
        columns: [
          col('date', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('guest_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('meal_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('portions', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['guest_id', 'meal_id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'signa_location',
        columns: [
          col('geo_location', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'team',
        columns: [
          col('code', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('color', 'character varying(30)', {
            notNull: true,
            default: lit('#000000'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('icon', 'character varying(255)', {
            notNull: true,
            default: lit('mdi-circle'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('name', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
        ],
        constraints: [primaryKey(['code'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'team_permission',
        columns: [
          col('permission_name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('team_code', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
        ],
        constraints: [primaryKey(['permission_name', 'team_code'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'transaction',
        columns: [
          col('amount', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('context', 'character varying(255)', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('from', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_deleted', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('to', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('type', '"transaction_type"', {
            notNull: true,
            default: lit('TRANSFER'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'transaction_type' } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user',
        columns: [
          col('birth_date', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('comment', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('created_at', 'timestamp(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('first_name', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('has_approved_eula', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('has_signed_volunteer_charter', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('is_deleted', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('last_login_at', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('last_name', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('nickname', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('note', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('phone_number', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('profile_picture', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updated_at', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('zitadel_id', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_team',
        columns: [
          col('team_code', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['user_id', 'team_code'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'volunteer_availability',
        columns: [
          col('end', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('start', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 3 } },
          }),
          col('user_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignee',
        index: 'assignee_assignment_id_idx',
        columns: ['assignment_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignee',
        index: 'assignee_festival_task_id_idx',
        columns: ['festival_task_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assignee',
        index: 'assignee_user_id_idx',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'break_period',
        index: 'break_period_end_idx',
        columns: [{ name: 'end', direction: 'asc' }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'break_period',
        index: 'break_period_start_end_idx',
        columns: [
          { name: 'start', direction: 'asc' },
          { name: 'end', direction: 'asc' },
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'break_period',
        index: 'break_period_start_idx',
        columns: [{ name: 'start', direction: 'asc' }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'break_period',
        index: 'break_period_volunteer_id_start_end_key',
        columns: ['volunteer_id', 'start', 'end'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'catalog_category',
        index: 'catalog_category_path_key',
        columns: ['path'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'catalog_gear',
        index: 'catalog_gear_is_ponctual_usage_idx',
        columns: ['is_ponctual_usage'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'catalog_gear',
        index: 'catalog_gear_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'catalog_signage',
        index: 'catalog_signage_slug_key',
        columns: ['slug'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'charisma_period',
        index: 'charisma_period_end_idx',
        columns: [{ name: 'end', direction: 'asc' }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'charisma_period',
        index: 'charisma_period_start_end_idx',
        columns: [
          { name: 'start', direction: 'asc' },
          { name: 'end', direction: 'asc' },
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'charisma_period',
        index: 'charisma_period_start_idx',
        columns: [{ name: 'start', direction: 'asc' }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'configuration',
        index: 'configuration_key_key',
        columns: ['key'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'contractor',
        index: 'contractor_fa_id_id_key',
        columns: ['fa_id', 'id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'festival_activity',
        index: 'festival_activity_id_key',
        columns: ['id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'festival_activity_history',
        index: 'festival_activity_history_fa_id_event_instigatorId_at_key',
        columns: ['fa_id', 'event', 'instigatorId', 'at'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'festival_task',
        index: 'festival_task_id_key',
        columns: ['id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'festival_task_history',
        index: 'festival_task_history_ft_id_event_instigator_id_at_key',
        columns: ['ft_id', 'event', 'instigator_id', 'at'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'friend',
        index: 'friend_friend_id_idx',
        columns: ['friend_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'friend',
        index: 'friend_requestor_id_idx',
        columns: ['requestor_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_record',
        index: 'inventory_record_gear_id_storage_key',
        columns: ['gear_id', 'storage'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'overclic_score',
        index: 'overclic_score_user_id_idx',
        columns: ['user_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'permission',
        index: 'permission_name_key',
        columns: ['name'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'team',
        index: 'team_code_key',
        columns: ['code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'team',
        index: 'team_name_key',
        columns: ['name'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'transaction',
        index: 'transaction_is_deleted_idx',
        columns: ['is_deleted'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user',
        index: 'user_email_key',
        columns: ['email'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'user',
        index: 'user_is_deleted_idx',
        columns: ['is_deleted'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user',
        index: 'user_zitadel_id_key',
        columns: ['zitadel_id'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'volunteer_availability',
        index: 'volunteer_availability_end_idx',
        columns: [{ name: 'end', direction: 'asc' }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'volunteer_availability',
        index: 'volunteer_availability_start_end_idx',
        columns: [
          { name: 'start', direction: 'asc' },
          { name: 'end', direction: 'asc' },
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'volunteer_availability',
        index: 'volunteer_availability_start_idx',
        columns: [{ name: 'start', direction: 'asc' }],
      }),
      this.createIndex({
        schema: 'public',
        table: 'volunteer_availability',
        index: 'volunteer_availability_user_id_start_end_key',
        columns: ['user_id', 'start', 'end'],
        extras: { unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignee',
        foreignKey: {
          name: 'assignee_festival_task_id_fkey',
          columns: ['festival_task_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignee',
        foreignKey: {
          name: 'assignee_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignee',
        foreignKey: {
          name: 'assignee_assignment_id_mobilization_id_festival_task_id_fkey',
          columns: ['assignment_id', 'mobilization_id', 'festival_task_id'],
          references: {
            schema: 'public',
            table: 'assignment',
            columns: ['id', 'mobilization_id', 'festival_task_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignee',
        foreignKey: {
          name: 'assignee_mobilization_id_festival_task_id_fkey',
          columns: ['mobilization_id', 'festival_task_id'],
          references: {
            schema: 'public',
            table: 'festival_task_mobilization',
            columns: ['id', 'ft_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignee',
        foreignKey: {
          name: 'assignee_team_code_mobilization_id_festival_task_id_fkey',
          columns: ['team_code', 'mobilization_id', 'festival_task_id'],
          references: {
            schema: 'public',
            table: 'festival_task_mobilization_team',
            columns: ['team_code', 'mobilization_id', 'mobilization_ft_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignment',
        foreignKey: {
          name: 'assignment_festival_task_id_fkey',
          columns: ['festival_task_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assignment',
        foreignKey: {
          name: 'assignment_mobilization_id_festival_task_id_fkey',
          columns: ['mobilization_id', 'festival_task_id'],
          references: {
            schema: 'public',
            table: 'festival_task_mobilization',
            columns: ['id', 'ft_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'borrow_gear_request',
        foreignKey: {
          name: 'borrow_gear_request_borrow_id_fkey',
          columns: ['borrow_id'],
          references: { schema: 'public', table: 'borrow', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'borrow_gear_request',
        foreignKey: {
          name: 'borrow_gear_request_gear_slug_fkey',
          columns: ['gear_slug'],
          references: { schema: 'public', table: 'catalog_gear', columns: ['slug'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'break_period',
        foreignKey: {
          name: 'break_period_volunteer_id_fkey',
          columns: ['volunteer_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'catalog_category',
        foreignKey: {
          name: 'catalog_category_owner_code_fkey',
          columns: ['owner_code'],
          references: { schema: 'public', table: 'team', columns: ['code'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'catalog_category',
        foreignKey: {
          name: 'catalog_category_parent_fkey',
          columns: ['parent'],
          references: { schema: 'public', table: 'catalog_category', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'catalog_gear',
        foreignKey: {
          name: 'catalog_gear_category_id_fkey',
          columns: ['category_id'],
          references: { schema: 'public', table: 'catalog_category', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'charisma_event_participation',
        foreignKey: {
          name: 'charisma_event_participation_participant_id_fkey',
          columns: ['participant_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'contractor',
        foreignKey: {
          name: 'contractor_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'contribution',
        foreignKey: {
          name: 'contribution_adherent_id_fkey',
          columns: ['adherent_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity',
        foreignKey: {
          name: 'festival_activity_adherent_id_fkey',
          columns: ['adherent_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity',
        foreignKey: {
          name: 'festival_activity_location_id_fkey',
          columns: ['location_id'],
          references: { schema: 'public', table: 'signa_location', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity',
        foreignKey: {
          name: 'festival_activity_team_code_fkey',
          columns: ['team_code'],
          references: { schema: 'public', table: 'team', columns: ['code'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_electricity_supply',
        foreignKey: {
          name: 'festival_activity_electricity_supply_festival_supply_id_fkey',
          columns: ['festival_supply_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_feedback',
        foreignKey: {
          name: 'festival_activity_feedback_author_id_fkey',
          columns: ['author_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_feedback',
        foreignKey: {
          name: 'festival_activity_feedback_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_history',
        foreignKey: {
          name: 'festival_activity_history_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_history',
        foreignKey: {
          name: 'festival_activity_history_instigatorId_fkey',
          columns: ['instigatorId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_inquiry_request',
        foreignKey: {
          name: 'festival_activity_inquiry_request_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_inquiry_request',
        foreignKey: {
          name: 'festival_activity_inquiry_request_slug_fkey',
          columns: ['slug'],
          references: { schema: 'public', table: 'catalog_gear', columns: ['slug'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_review',
        foreignKey: {
          name: 'festival_activity_review_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_signage',
        foreignKey: {
          name: 'festival_activity_signage_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_signage',
        foreignKey: {
          name: 'festival_activity_signage_catalogItemId_fkey',
          columns: ['catalogItemId'],
          references: { schema: 'public', table: 'catalog_signage', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_time_window_general',
        foreignKey: {
          name: 'festival_activity_time_window_general_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_activity_time_window_inquiry',
        foreignKey: {
          name: 'festival_activity_time_window_inquiry_fa_id_fkey',
          columns: ['fa_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task',
        foreignKey: {
          name: 'festival_task_administrator_id_fkey',
          columns: ['administrator_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task',
        foreignKey: {
          name: 'festival_task_appointment_id_fkey',
          columns: ['appointment_id'],
          references: { schema: 'public', table: 'signa_location', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task',
        foreignKey: {
          name: 'festival_task_festival_activity_id_fkey',
          columns: ['festival_activity_id'],
          references: { schema: 'public', table: 'festival_activity', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task',
        foreignKey: {
          name: 'festival_task_reviewer_id_fkey',
          columns: ['reviewer_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task',
        foreignKey: {
          name: 'festival_task_team_code_fkey',
          columns: ['team_code'],
          references: { schema: 'public', table: 'team', columns: ['code'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_contact',
        foreignKey: {
          name: 'festival_task_contact_contact_id_fkey',
          columns: ['contact_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_contact',
        foreignKey: {
          name: 'festival_task_contact_festival_task_id_fkey',
          columns: ['festival_task_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_feedback',
        foreignKey: {
          name: 'festival_task_feedback_ft_id_fkey',
          columns: ['ft_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_feedback',
        foreignKey: {
          name: 'festival_task_feedback_author_id_fkey',
          columns: ['author_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_history',
        foreignKey: {
          name: 'festival_task_history_ft_id_fkey',
          columns: ['ft_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_history',
        foreignKey: {
          name: 'festival_task_history_instigator_id_fkey',
          columns: ['instigator_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_in_charge_volunteer',
        foreignKey: {
          name: 'festival_task_in_charge_volunteer_festival_task_id_fkey',
          columns: ['festival_task_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_in_charge_volunteer',
        foreignKey: {
          name: 'festival_task_in_charge_volunteer_volunteer_id_fkey',
          columns: ['volunteer_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_inquiry_request',
        foreignKey: {
          name: 'festival_task_inquiry_request_ft_id_fkey',
          columns: ['ft_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_inquiry_request',
        foreignKey: {
          name: 'festival_task_inquiry_request_slug_fkey',
          columns: ['slug'],
          references: { schema: 'public', table: 'catalog_gear', columns: ['slug'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_mobilization',
        foreignKey: {
          name: 'festival_task_mobilization_ft_id_fkey',
          columns: ['ft_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_mobilization_team',
        foreignKey: {
          name: 'festival_task_mobilization_team_team_code_fkey',
          columns: ['team_code'],
          references: { schema: 'public', table: 'team', columns: ['code'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_mobilization_team',
        foreignKey: {
          name: 'festival_task_mobilization_team_mobilization_id_mobilizati_fkey',
          columns: ['mobilization_id', 'mobilization_ft_id'],
          references: {
            schema: 'public',
            table: 'festival_task_mobilization',
            columns: ['id', 'ft_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_mobilization_volunteer',
        foreignKey: {
          name: 'festival_task_mobilization_volunteer_volunteer_id_fkey',
          columns: ['volunteer_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_mobilization_volunteer',
        foreignKey: {
          name: 'festival_task_mobilization_volunteer_mobilization_id_mobil_fkey',
          columns: ['mobilization_id', 'mobilization_ft_id'],
          references: {
            schema: 'public',
            table: 'festival_task_mobilization',
            columns: ['id', 'ft_id'],
          },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'festival_task_review',
        foreignKey: {
          name: 'festival_task_review_ft_id_fkey',
          columns: ['ft_id'],
          references: { schema: 'public', table: 'festival_task', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'friend',
        foreignKey: {
          name: 'friend_friend_id_fkey',
          columns: ['friend_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'friend',
        foreignKey: {
          name: 'friend_requestor_id_fkey',
          columns: ['requestor_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_record',
        foreignKey: {
          name: 'inventory_record_gear_id_fkey',
          columns: ['gear_id'],
          references: { schema: 'public', table: 'catalog_gear', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'membership_application',
        foreignKey: {
          name: 'membership_application_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'overclic_score',
        foreignKey: {
          name: 'overclic_score_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'preference',
        foreignKey: {
          name: 'preference_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'shared_meal',
        foreignKey: {
          name: 'shared_meal_chef_id_fkey',
          columns: ['chef_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'shotgun',
        foreignKey: {
          name: 'shotgun_guest_id_fkey',
          columns: ['guest_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'shotgun',
        foreignKey: {
          name: 'shotgun_meal_id_fkey',
          columns: ['meal_id'],
          references: { schema: 'public', table: 'shared_meal', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'team_permission',
        foreignKey: {
          name: 'team_permission_permission_name_fkey',
          columns: ['permission_name'],
          references: { schema: 'public', table: 'permission', columns: ['name'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'team_permission',
        foreignKey: {
          name: 'team_permission_team_code_fkey',
          columns: ['team_code'],
          references: { schema: 'public', table: 'team', columns: ['code'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'transaction',
        foreignKey: {
          name: 'transaction_from_fkey',
          columns: ['from'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'transaction',
        foreignKey: {
          name: 'transaction_to_fkey',
          columns: ['to'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_team',
        foreignKey: {
          name: 'user_team_team_code_fkey',
          columns: ['team_code'],
          references: { schema: 'public', table: 'team', columns: ['code'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_team',
        foreignKey: {
          name: 'user_team_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'volunteer_availability',
        foreignKey: {
          name: 'volunteer_availability_user_id_fkey',
          columns: ['user_id'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
