CREATE TYPE public.app_role AS ENUM ('resident', 'staff', 'admin');

CREATE TABLE public.condominiums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'Condomínio Residencial',
  developer_name text NOT NULL,
  branding jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.condominiums TO anon, authenticated;
GRANT ALL ON public.condominiums TO service_role;
ALTER TABLE public.condominiums ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  condominium_id uuid NOT NULL REFERENCES public.condominiums(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'resident',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, condominium_id, role)
);
CREATE INDEX user_roles_condominium_id_idx ON public.user_roles (condominium_id);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own condominium roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY "Anonymous users read only demo condominiums" ON public.condominiums
  FOR SELECT TO anon
  USING (is_demo);
CREATE POLICY "Members read their condominiums and demo" ON public.condominiums
  FOR SELECT TO authenticated
  USING (
    is_demo
    OR id IN (
      SELECT condominium_id FROM public.user_roles
      WHERE user_id = (select auth.uid())
    )
  );

CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  condominium_id uuid NOT NULL REFERENCES public.condominiums(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  cta_label text NOT NULL,
  target_path text NOT NULL DEFAULT '/',
  image_url text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX campaigns_condominium_id_position_idx ON public.campaigns (condominium_id, position);
GRANT SELECT ON public.campaigns TO anon, authenticated;
GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anonymous users read active demo campaigns" ON public.campaigns
  FOR SELECT TO anon
  USING (
    is_active
    AND condominium_id IN (SELECT id FROM public.condominiums WHERE is_demo)
  );
CREATE POLICY "Members read active campaigns" ON public.campaigns
  FOR SELECT TO authenticated
  USING (
    is_active
    AND (
      condominium_id IN (SELECT id FROM public.condominiums WHERE is_demo)
      OR condominium_id IN (
        SELECT condominium_id FROM public.user_roles
        WHERE user_id = (select auth.uid())
      )
    )
  );

CREATE TABLE public.occupancy_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  condominium_id uuid NOT NULL REFERENCES public.condominiums(id) ON DELETE CASCADE,
  name text NOT NULL,
  icon_key text NOT NULL,
  current_usage integer NOT NULL DEFAULT 0,
  capacity integer NOT NULL,
  unit_label text NOT NULL DEFAULT 'pessoas',
  position integer NOT NULL DEFAULT 0,
  reservation_only boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX occupancy_areas_condominium_id_position_idx ON public.occupancy_areas (condominium_id, position);
GRANT SELECT ON public.occupancy_areas TO anon, authenticated;
GRANT ALL ON public.occupancy_areas TO service_role;
ALTER TABLE public.occupancy_areas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anonymous users read demo occupancy" ON public.occupancy_areas
  FOR SELECT TO anon
  USING (
    NOT reservation_only
    AND condominium_id IN (SELECT id FROM public.condominiums WHERE is_demo)
  );
CREATE POLICY "Members read condominium occupancy" ON public.occupancy_areas
  FOR SELECT TO authenticated
  USING (
    NOT reservation_only
    AND (
      condominium_id IN (SELECT id FROM public.condominiums WHERE is_demo)
      OR condominium_id IN (
        SELECT condominium_id FROM public.user_roles
        WHERE user_id = (select auth.uid())
      )
    )
  );

ALTER PUBLICATION supabase_realtime ADD TABLE public.occupancy_areas;

INSERT INTO public.condominiums (id, slug, name, kind, developer_name, branding, is_demo) VALUES (
  '10000000-0000-0000-0000-000000000001',
  'tagua-life-center-demo',
  'Taguá Life Center',
  'Condomínio Residencial',
  'Tecnisa',
  '{
    "background": "#06111F",
    "card": "#0D1B2D",
    "accent": "#FF9D1E",
    "accentStrong": "#FF7A18",
    "logo": "tecnisa"
  }'::jsonb,
  true
);

INSERT INTO public.campaigns (id, condominium_id, title, description, cta_label, target_path, image_url, position) VALUES
  (
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'Novas áreas de lazer',
    'Mais conforto, bem-estar e qualidade de vida.',
    'Saiba mais',
    '/reservas',
    '/__l5e/assets-v1/ff87a3fe-b563-4ddd-bb21-11d60f06a475/areas-lazer.jpg',
    1
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    'Seu bem-estar em movimento',
    'Um espaço completo para cuidar de você.',
    'Conheça',
    '/reservas',
    '/__l5e/assets-v1/657084d7-e89c-403d-8dd6-05757d3f32c7/academia.jpg',
    2
  ),
  (
    '20000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000001',
    'Encomendas sem preocupação',
    'Acompanhe recebimentos e retiradas pelo app.',
    'Acompanhar',
    '/encomendas',
    '/__l5e/assets-v1/17a2e2a9-dda1-4b30-a293-222b95f19cca/encomendas.jpg',
    3
  );

INSERT INTO public.occupancy_areas (id, condominium_id, name, icon_key, current_usage, capacity, unit_label, position, reservation_only, updated_at) VALUES
  (
    '30000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'Academia',
    'gym',
    12,
    25,
    'pessoas',
    1,
    false,
    '2026-12-23T17:44:00Z'
  ),
  (
    '30000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    'Sala de Estudo',
    'study',
    4,
    12,
    'pessoas',
    2,
    false,
    '2026-12-23T17:44:00Z'
  ),
  (
    '30000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000001',
    'Piscina',
    'pool',
    18,
    40,
    'pessoas',
    3,
    false,
    '2026-12-23T17:44:00Z'
  ),
  (
    '30000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000001',
    'Lavanderia',
    'laundry',
    8,
    12,
    'máquinas em uso',
    4,
    false,
    '2026-12-23T17:44:00Z'
  );