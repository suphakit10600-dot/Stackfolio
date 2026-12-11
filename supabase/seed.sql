-- Optional starter skills. Safe to run more than once, after migrations 0001-0008.
-- Icon keys come from src/lib/tech-icons.tsx; categories come from migration 0006.
-- Existing technologies without a category are assigned one; others are untouched.
insert into public.technologies (name, icon, category_id)
select v.name, v.icon, c.id
from (values
  ('TypeScript',   'braces',     'Languages'),
  ('JavaScript',   'file-code',  'Languages'),
  ('React',        'atom',       'Frontend'),
  ('Next.js',      'layers',     'Frontend'),
  ('Tailwind CSS', 'palette',    'Frontend'),
  ('Node.js',      'server',     'Backend'),
  ('PostgreSQL',   'database',   'Database'),
  ('Supabase',     'zap',        'Database'),
  ('Docker',       'box',        'Tools & Others'),
  ('Git',          'git-branch', 'Tools & Others')
) as v(name, icon, category)
left join public.skill_categories c on lower(c.name) = lower(v.category)
on conflict ((lower(name))) do update
  set category_id = coalesce(public.technologies.category_id, excluded.category_id);
