import { User } from '../types';

const SUPER_ADMIN_EMAILS = new Set(['hemantparmarrr@gmail.com']);

export function isUserAdminForExport(user?: User | null): boolean {
  if (!user) return false;
  const email = String(user.email || '').trim().toLowerCase();
  if (email && SUPER_ADMIN_EMAILS.has(email)) return true;
  const role = String(user.role || '').trim().toUpperCase();
  return role.includes('ADMIN');
}

/**
 * Downloads an Admin-only Excel (.csv) export from a protected server route
 * by sending verified admin identity headers and streaming the file response.
 */
export async function downloadAdminCsv(
  endpoint: string,
  currentUser: User | null | undefined,
  fallbackFilename: string
): Promise<boolean> {
  if (!isUserAdminForExport(currentUser)) {
    return false;
  }

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'x-admin-user-id': String(currentUser?.id || ''),
        'x-admin-mobile': String(currentUser?.mobile || ''),
        'x-admin-email': String(currentUser?.email || ''),
        'x-admin-username': String(currentUser?.username || ''),
      },
    });

    if (!res.ok) {
      return false;
    }

    const blob = await res.blob();
    let filename = fallbackFilename;
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    if (match && match[1]) {
      filename = match[1];
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
