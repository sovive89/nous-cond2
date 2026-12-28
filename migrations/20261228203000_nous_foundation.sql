-- NØUS Condomínios | Foundation | PostgreSQL 17 / AWS Amplify Gen 3
-- Private, server-only schemas. No browser grants; RLS defaults to deny.
-- Auth identities are mapped by verified issuer + subject, never by email alone.
CREATE SCHEMA nous_core;
CREATE SCHEMA nous_identity;
CREATE SCHEMA nous_audit;
REVOKE ALL ON SCHEMA nous_core, nous_identity, nous_audit FROM PUBLIC;

CREATE TABLE nous_core.developers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (length(trim(name)) > 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE nous_core.condominiums (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 developer_id uuid REFERENCES nous_core.developers(id),
 slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 name text NOT NULL, kind text NOT NULL DEFAULT 'residential',
 timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
 is_demo boolean NOT NULL DEFAULT false,
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE nous_core.buildings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 name text NOT NULL, active boolean NOT NULL DEFAULT true,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,name)
);
CREATE TABLE nous_core.floors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, building_id uuid NOT NULL,
 label text NOT NULL, sort_order integer NOT NULL DEFAULT 0,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,building_id,id),
 UNIQUE (condominium_id,building_id,label),
 FOREIGN KEY (condominium_id,building_id) REFERENCES nous_core.buildings(condominium_id,id)
);
CREATE TABLE nous_core.units (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, building_id uuid NOT NULL, floor_id uuid,
 number text NOT NULL, active boolean NOT NULL DEFAULT true,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,building_id,number),
 FOREIGN KEY (condominium_id,building_id) REFERENCES nous_core.buildings(condominium_id,id),
 FOREIGN KEY (condominium_id,building_id,floor_id) REFERENCES nous_core.floors(condominium_id,building_id,id)
);
CREATE TABLE nous_core.tenant_settings (
 condominium_id uuid PRIMARY KEY REFERENCES nous_core.condominiums(id),
 branding jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(branding)='object'),
 settings jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(settings)='object'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE nous_core.enabled_modules (
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 module_key text NOT NULL CHECK (module_key ~ '^[a-z][a-z0-9_-]*$'),
 enabled boolean NOT NULL DEFAULT false,
 PRIMARY KEY (condominium_id,module_key)
);
CREATE TABLE nous_core.common_areas (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 building_id uuid, name text NOT NULL, slug text NOT NULL,
 description text, capacity integer CHECK (capacity > 0),
 usage_mode text NOT NULL CHECK (usage_mode IN ('open','reservation_only','mixed')),
 occupancy_unit text NOT NULL DEFAULT 'people',
 active boolean NOT NULL DEFAULT true,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,slug),
 FOREIGN KEY (condominium_id,building_id) REFERENCES nous_core.buildings(condominium_id,id)
);
CREATE TABLE nous_core.documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 title text NOT NULL, object_key text NOT NULL,
 classification text NOT NULL DEFAULT 'restricted' CHECK (classification IN ('resident','staff','restricted')),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,object_key)
);
CREATE TABLE nous_core.area_media (
 condominium_id uuid NOT NULL, area_id uuid NOT NULL, document_id uuid NOT NULL,
 position integer NOT NULL DEFAULT 0 CHECK (position >= 0),
 PRIMARY KEY (condominium_id,area_id,document_id),
 FOREIGN KEY (condominium_id,area_id) REFERENCES nous_core.common_areas(condominium_id,id),
 FOREIGN KEY (condominium_id,document_id) REFERENCES nous_core.documents(condominium_id,id)
);

CREATE TABLE nous_identity.users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 issuer text NOT NULL, subject text NOT NULL,
 active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (issuer,subject)
);
CREATE TABLE nous_identity.persons (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 user_id uuid REFERENCES nous_identity.users(id),
 full_name text NOT NULL CHECK (length(trim(full_name)) > 0),
 email text, phone text, avatar_object_key text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,user_id)
);
CREATE TABLE nous_identity.residents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, person_id uuid NOT NULL,
 active boolean NOT NULL DEFAULT true,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,person_id),
 FOREIGN KEY (condominium_id,person_id) REFERENCES nous_identity.persons(condominium_id,id)
);
CREATE TABLE nous_identity.unit_memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, unit_id uuid NOT NULL, resident_id uuid NOT NULL,
 relationship text NOT NULL CHECK (relationship IN ('owner','tenant','dependent','occupant')),
 valid_from timestamptz NOT NULL DEFAULT now(), valid_until timestamptz,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended','ended')),
 CHECK (valid_until IS NULL OR valid_until > valid_from),
 UNIQUE (condominium_id,id),
 FOREIGN KEY (condominium_id,unit_id) REFERENCES nous_core.units(condominium_id,id),
 FOREIGN KEY (condominium_id,resident_id) REFERENCES nous_identity.residents(condominium_id,id)
);
CREATE UNIQUE INDEX unit_memberships_one_active ON nous_identity.unit_memberships(condominium_id,unit_id,resident_id) WHERE status='active';
CREATE INDEX unit_memberships_resident_idx ON nous_identity.unit_memberships(condominium_id,resident_id);
CREATE TABLE nous_identity.employees (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, person_id uuid NOT NULL,
 job_title text, active boolean NOT NULL DEFAULT true,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,person_id),
 FOREIGN KEY (condominium_id,person_id) REFERENCES nous_identity.persons(condominium_id,id)
);
CREATE TABLE nous_identity.roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 role_key text NOT NULL, name text NOT NULL,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,role_key)
);
CREATE TABLE nous_identity.permissions (
 permission_key text PRIMARY KEY, description text NOT NULL
);
CREATE TABLE nous_identity.role_permissions (
 condominium_id uuid NOT NULL, role_id uuid NOT NULL,
 permission_key text NOT NULL REFERENCES nous_identity.permissions(permission_key),
 PRIMARY KEY (condominium_id,role_id,permission_key),
 FOREIGN KEY (condominium_id,role_id) REFERENCES nous_identity.roles(condominium_id,id)
);
CREATE TABLE nous_identity.user_roles (
 condominium_id uuid NOT NULL, person_id uuid NOT NULL, role_id uuid NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz,
 PRIMARY KEY (condominium_id,person_id,role_id),
 FOREIGN KEY (condominium_id,person_id) REFERENCES nous_identity.persons(condominium_id,id),
 FOREIGN KEY (condominium_id,role_id) REFERENCES nous_identity.roles(condominium_id,id),
 CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);
CREATE TABLE nous_identity.user_preferences (
 condominium_id uuid NOT NULL, person_id uuid NOT NULL,
 theme text NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light','system')),
 push_enabled boolean NOT NULL DEFAULT true, email_digest boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (condominium_id,person_id),
 FOREIGN KEY (condominium_id,person_id) REFERENCES nous_identity.persons(condominium_id,id)
);

CREATE TABLE nous_audit.audit_logs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 actor_person_id uuid, action text NOT NULL, entity_type text NOT NULL, entity_id uuid,
 request_id uuid, occurred_at timestamptz NOT NULL DEFAULT now(),
 outcome text NOT NULL CHECK (outcome IN ('success','denied','failure')),
 metadata jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(metadata)='object'),
 FOREIGN KEY (condominium_id,actor_person_id) REFERENCES nous_identity.persons(condominium_id,id)
);
CREATE INDEX audit_tenant_time_idx ON nous_audit.audit_logs(condominium_id,occurred_at DESC);
CREATE TABLE nous_audit.consent_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, person_id uuid NOT NULL,
 purpose text NOT NULL, notice_version text NOT NULL,
 granted_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz,
 CHECK (revoked_at IS NULL OR revoked_at >= granted_at),
 FOREIGN KEY (condominium_id,person_id) REFERENCES nous_identity.persons(condominium_id,id)
);
CREATE TABLE nous_audit.privacy_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, person_id uuid NOT NULL,
 request_type text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
 FOREIGN KEY (condominium_id,person_id) REFERENCES nous_identity.persons(condominium_id,id)
);
CREATE TABLE nous_audit.event_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 event_type text NOT NULL, aggregate_id uuid NOT NULL,
 idempotency_key text NOT NULL, payload jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(payload)='object'),
 created_at timestamptz NOT NULL DEFAULT now(), available_at timestamptz NOT NULL DEFAULT now(),
 published_at timestamptz, attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
 UNIQUE (condominium_id,idempotency_key)
);
CREATE INDEX event_outbox_pending_idx ON nous_audit.event_outbox(available_at) WHERE published_at IS NULL;
CREATE TABLE nous_audit.integration_configs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL REFERENCES nous_core.condominiums(id),
 integration_key text NOT NULL, enabled boolean NOT NULL DEFAULT false,
 config jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(config)='object'),
 secret_reference text,
 UNIQUE (condominium_id,id), UNIQUE (condominium_id,integration_key)
);
CREATE TABLE nous_audit.integration_jobs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 condominium_id uuid NOT NULL, integration_id uuid NOT NULL,
 status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','running','succeeded','failed','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz,
 FOREIGN KEY (condominium_id,integration_id) REFERENCES nous_audit.integration_configs(condominium_id,id)
);
-- Do not expose any table through direct browser access. The later API migration
-- must add narrowly scoped runtime grants and policies after auth is verified.
DO $$
DECLARE t record;
BEGIN
 FOR t IN SELECT schemaname,tablename FROM pg_tables WHERE schemaname IN ('nous_core','nous_identity','nous_audit') LOOP
  EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY',t.schemaname,t.tablename);
  EXECUTE format('REVOKE ALL ON TABLE %I.%I FROM PUBLIC',t.schemaname,t.tablename);
 END LOOP;
END $$;
