/**
 * بنية بيانات الأعمال — تُقرأ الآن من قاعدة البيانات وتُدار من لوحة التحكم.
 * previewImage = null يعني عدم توفر لقطة للموقع (تُعرض معاينة بديلة أنيقة).
 */
export type Project = {
  id: string;
  slug: string;
  title: string;
  url: string;
  previewImage: string | null;
  category: string;
  description: string;
  featured: boolean;
  order: number;
  tags: string[];
  /** غير مُتوفّر إلا عند اختياره صراحةً (مثل لوحة إدارة الأعمال). */
  published?: boolean;
};

export type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  url: string;
  preview_image: string | null;
  category: string;
  description: string;
  featured: boolean;
  sort_order: number;
  tags: string[];
  published?: boolean;
};

export function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    url: row.url,
    previewImage: row.preview_image,
    category: row.category,
    description: row.description,
    featured: row.featured,
    order: row.sort_order,
    tags: row.tags ?? [],
    ...(row.published !== undefined && { published: row.published }),
  };
}

export function sortProjects(list: Project[]): Project[] {
  return [...list].sort(
    (a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order,
  );
}
