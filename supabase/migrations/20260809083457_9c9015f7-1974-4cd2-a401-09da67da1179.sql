CREATE TYPE public.app_role AS ENUM ('admin','user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_role
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  url text NOT NULL,
  preview_image text,
  category text NOT NULL DEFAULT 'تصميم وتطوير موقع إلكتروني',
  description text NOT NULL DEFAULT '',
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 100,
  tags text[] NOT NULL DEFAULT '{}',
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public reads published projects" ON public.projects FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "admins read all projects" ON public.projects FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update projects" ON public.projects FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins delete projects" ON public.projects FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.projects (slug,title,url,preview_image,category,description,featured,sort_order,tags) VALUES
('ahmedelmadni','أحمد المدني','https://ahmedelmadni.com','/__l5e/assets-v1/914071f2-783b-4762-a88b-e69083c34578/ahmedelmadni.jpg','موقع شخصي','موقع تعريفي احترافي بهوية واضحة وتجربة تصفح مباشرة.',true,1,ARRAY['تصميم','تطوير']),
('ayaelmadni','د. آية المدني','https://ayaelmadni.online','/__l5e/assets-v1/dc9de751-bccc-49c5-b41c-a8fb3059d398/ayaelmadni.jpg','موقع خدمات','موقع خدمات طبية بواجهة هادئة ومسار حجز وتواصل واضح.',true,2,ARRAY['تصميم','تطوير']),
('madni-realstate','مدني العقارية','https://madni-realstate.online','/__l5e/assets-v1/814248d2-10c7-46ce-b8fe-cb1f9c582dae/madni-realstate.jpg','موقع عقاري','عرض عقاري منظم مع تصفح سلس ومسار تواصل مباشر.',true,3,ARRAY['عقار','تطوير']),
('kidzy','كيدزي','https://kidzy.life','/__l5e/assets-v1/e6d5f179-bce1-4656-af38-927e983b6e01/kidzy.jpg','منصة أطفال','منصة محتوى موجّهة للأطفال والأسر بواجهة مرحة وسهلة.',true,4,ARRAY['منصة','تجربة مستخدم']),
('snip-fgYzOn','رصد','https://snip.sa/fgYzOn','/__l5e/assets-v1/184395cd-5810-46db-9cb9-77426c797592/snip-fgYzOn.jpg','منصة رقمية','منصة رقمية بواجهة عربية بسيطة ولوحة استخدام واضحة.',false,6,ARRAY['منصة']),
('snip-j2MmTd','بائعة السعادة','https://snip.sa/j2MmTd','/__l5e/assets-v1/03cd00e2-db79-478a-b3d5-c0b3b856f615/snip-j2MmTd.jpg','متجر إلكتروني','متجر إلكتروني لعرض المنتجات والخدمات بتجربة شراء مباشرة.',false,7,ARRAY['تجارة إلكترونية']),
('snip-e8XerW','MemoFlow','https://snip.sa/e8XerW','/__l5e/assets-v1/2e34809b-4aae-4728-ba02-e5517ceafd63/snip-e8XerW.jpg','منصة رقمية','منصة رقمية لتنظيم المحتوى والملاحظات بواجهة نظيفة.',false,8,ARRAY['منصة']),
('snip-vM2vjq','منصة تعليمية','https://snip.sa/vM2vjq','/__l5e/assets-v1/1f219d64-3b0f-42eb-830b-d96b387c3871/snip-vM2vjq.jpg','منصة تعليمية','منصة تعليمية تعرض المواد والمسارات بشكل منظم.',false,9,ARRAY['تعليم']),
('snip-C2GDHj','Pixoria','https://snip.sa/C2GDHj','/__l5e/assets-v1/f6f570d7-bd13-4b3f-ae70-228bb0e2b2e9/snip-C2GDHj.jpg','منصة رقمية','منصة رقمية لمعالجة وتوليد المحتوى البصري.',false,10,ARRAY['منصة']),
('snip-A1cCDY','CineAI Camera Pro','https://snip.sa/A1cCDY','/__l5e/assets-v1/9a6fd2f8-bf1c-4e62-b572-b494279f0b28/snip-A1cCDY.jpg','منصة رقمية','واجهة رقمية لتجربة تصوير وإنتاج بصري متقدمة.',false,12,ARRAY['منصة']),
('snip-4EkjsC','مكتبة نور','https://snip.sa/4EkjsC','/__l5e/assets-v1/2e0aa7f0-7f10-49cf-939c-b7f8a160bf8d/snip-4EkjsC.jpg','متجر إلكتروني','متجر إلكتروني لعرض المنتجات وتسهيل الطلب.',false,13,ARRAY['تجارة إلكترونية']),
('snip-SXeypV','ALTR°','https://snip.sa/SXeypV','/__l5e/assets-v1/fdfb46c6-a419-46fd-84f2-f86e8a6c3144/snip-SXeypV.jpg','متجر إلكتروني','متجر إلكتروني بهوية بصرية عصرية وتجربة تصفح مركّزة.',false,14,ARRAY['تجارة إلكترونية','هوية']);