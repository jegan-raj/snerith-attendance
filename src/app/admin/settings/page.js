import { isAdmin } from '@/lib/session';
import { Top } from '@/components/admin/AdminShell';
import SettingsForm from '@/components/admin/SettingsForm';
import { getSettings, listHolidays } from '@/lib/settings';

export default async function SettingsPage() {
  if (!(await isAdmin())) return null;   // the layout alone does not protect page data
  const [s, h] = await Promise.all([getSettings(true), listHolidays()]);
  return (<><Top title="Settings" sub="Attendance rules, weekly off and holidays" /><SettingsForm settings={s} holidays={h} /></>);
}
