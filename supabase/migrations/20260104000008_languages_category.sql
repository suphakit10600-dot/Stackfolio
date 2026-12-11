-- =====================================================================
-- DevFolio :: 0008 "Languages" skill category
--
-- Projects show their technologies grouped by category (Languages, Backend,
-- Frontend, Database, Tools ...). This adds a "Languages" group. Safe to run
-- more than once, and after migrations 0001-0007.
-- =====================================================================

insert into public.skill_categories (name, name_th, sort_order)
values ('Languages', 'ภาษาโปรแกรม', 5)
on conflict ((lower(name))) do nothing;

-- Only technologies that have no category yet are moved. Anything you already
-- filed under another category is left exactly as it is.
update public.technologies t
set category_id = c.id
from public.skill_categories c
where lower(c.name) = 'languages'
  and t.category_id is null
  and lower(t.name) in (
    'typescript', 'javascript', 'python', 'java', 'c#', 'c++', 'c', 'go',
    'rust', 'php', 'kotlin', 'swift', 'dart', 'ruby', 'sql', 'html', 'css'
  );
