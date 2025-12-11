export enum Gender {
    MALE = 'MALE',
    FEMALE = 'FEMALE'
  }
  
  export enum Status {
    APPROVED = 'APPROVED',
    PENDING = 'PENDING',
    REJECTED = 'REJECTED'
  }
  export enum State {
    ARIANA = 'ARIANA',
    BEJA = 'BEJA',
    BEN_AROUS = 'BEN_AROUS',
    BIZERTE = 'BIZERTE',
    GABES = 'GABES',
    GAFSA = 'GAFSA',
    JENDOUBA = 'JENDOUBA',
    KAIROUAN = 'KAIROUAN',
    KASSERINE = 'KASSERINE',
    KEBILI = 'KEBILI',
    KEF = 'KEF',
    MAHDIA = 'MAHDIA',
    MANOUBA = 'MANOUBA',
    MEDENINE = 'MEDENINE',
    MONASTIR = 'MONASTIR',
    NABEUL = 'NABEUL',
    SFAX = 'SFAX',
    SIDI_BOUZID = 'SIDI_BOUZID',
    SILIANA = 'SILIANA',
    SOUSSE = 'SOUSSE',
    TATAOUINE = 'TATAOUINE',
    TOZEUR = 'TOZEUR',
    TUNIS = 'TUNIS',
    ZAGHOUAN = 'ZAGHOUAN'
}
export interface Address {
    state: State;
    city: string;
    postalCode: string;
}

  export interface Doctor {
    id: number;
    firstName: string;
    lastName: string;
    birthDate?: string; 
    gender: Gender;
    phoneNumber?: string; 
    specialty: string;
    yearsExperience: string;
    status: Status;
    profileImage?: string | Blob | null; 
    profileImageContentType?: string;
    documentPdf?: Uint8Array | Blob;
    documentPdfBase64?: string;
    documentPdfName?: string;
    address: Address;
    bio?: String;
    schedule?: Schedule[];
    email: string
    
  }
export interface Slot {
  startTime: string;  
  endTime: string;    
 
}

export interface AvailableDay {
  dayOfWeek: number;  
  slots: Slot[];      
}

export interface Schedule {
  schedule: any;
  consultationDuration: any;
  doctorId: number;       
  availableDays: AvailableDay[];  
  duration: number;
}
export interface AvailableSlot {
  date: string;
  time: string;
  status: 'available' | 'booked' | 'rescheduled' | 'cancelled' | 'break' | 'day off' | 'passed' |'unattended';
  duration?: number;
  patientName?: string;
  patientImage?: string;
}

export interface SlotByDate {
  date: string;
  slots: AvailableSlot[];
}