import { ChevronRight, FileText, Images, Mail, Plus, Video } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AppLink } from '@/components/ui/AppLink';
import { List } from '@/components/ui/List';
import { hasAdminRoute } from '../shell/nav-items';

interface Task {
  id: string;
  to: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  /** Shown only when this page exists in the navigation. */
  requires?: string;
}

const TASKS: readonly Task[] = [
  {
    id: 'add-stone',
    to: '/admin/products/new',
    label: 'Add a stone',
    hint: 'Put a new stone on the website',
    icon: Plus,
  },
  {
    id: 'enquiries',
    to: '/admin/enquiries?unread=true',
    label: 'See new enquiries',
    hint: 'Read and answer your customers',
    icon: Mail,
  },
  {
    id: 'content',
    to: '/admin/content',
    label: 'Change the featured stones',
    hint: 'The stones shown first on the home page',
    icon: FileText,
  },
  {
    id: 'gallery',
    to: '/admin/gallery',
    label: 'Add photos to the gallery',
    hint: 'Show your finished work',
    icon: Images,
    requires: '/admin/gallery',
  },
  {
    id: 'home-video',
    to: '/admin/content',
    label: 'Change the home video',
    hint: 'The film at the top of the home page',
    icon: Video,
  },
];

/**
 * "What do you want to do?": the five jobs people come to the back-office for, as big buttons with one
 * line of help each (D-334). The Gallery shortcut appears once that page is in the menu; the home video is the first box of the Home page.
 */
export function TaskButtons() {
  const tasks = TASKS.filter((task) => !task.requires || hasAdminRoute(task.requires));
  return (
    <section className="adm-dash__section" aria-labelledby="tasks-heading">
      <h2 id="tasks-heading" className="adm-dash__title">
        What do you want to do?
      </h2>
      <List className="adm-tasks">
        {tasks.map((task) => {
          const Icon = task.icon;
          return (
            <li key={task.id}>
              <AppLink to={task.to} className="adm-task">
                <span className="adm-task__icon" aria-hidden="true">
                  <Icon size={24} />
                </span>
                <span className="adm-task__text">
                  <span className="adm-task__label">{task.label}</span>
                  <span className="adm-task__hint">{task.hint}</span>
                </span>
                <ChevronRight className="adm-task__go" size={18} aria-hidden="true" />
              </AppLink>
            </li>
          );
        })}
      </List>
    </section>
  );
}
