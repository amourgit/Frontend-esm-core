export interface DirectoryEmployee {
  id: string;
  uuid?: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: string;
  department: string;
  dimension: string; // Dimension organisationnelle de rattachement
  extension: string; // Numéro interne fixe (ex: 987-765-3210)
  phone: string;
  email: string;
  avatar: string;
  coverImage?: string;
  status: 'available' | 'busy' | 'meeting' | 'away' | 'offline';
  statusLabel: string;
  /** Aucune affectation en cours : la personne n'est plus en service. */
  outOfService: boolean;
  category: 'CANDIDATE' | 'EMPLOYEE' | 'FORMER';
  badge?: 'MVP' | 'Business Lead' | 'Admin' | 'HR' | 'Tech Lead' | 'Expert';
  skills: string[];
  group: string;
  bio?: string;
  manager?: string;
  customerSource?: string;
  lastOnline?: string;
  shippingAddress?: string;
  shippingName?: string;
  businessRole?: string;
  rating?: number;
  reviewsCount?: number;
}

export interface DirectoryDimension {
  id: string;
  name: string;
  employeeCount: number;
}

export function getEmployeeUuid(emp: DirectoryEmployee): string {
  return emp.uuid || `collab-${emp.id}`;
}

export function getEmployeeCover(emp: DirectoryEmployee): string {
  if (emp.coverImage) return emp.coverImage;
  return 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1920&auto=format&fit=crop&q=80';
}
