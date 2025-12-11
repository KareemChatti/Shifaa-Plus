export enum Gender {
    MALE = 'MALE',
    FEMALE = 'FEMALE'
}

export enum BloodType {
    A_POSITIVE = 'A_POSITIVE',
    A_NEGATIVE = 'A_NEGATIVE',
    B_POSITIVE = 'B_POSITIVE',
    B_NEGATIVE = 'B_NEGATIVE',
    O_POSITIVE = 'O_POSITIVE',
    O_NEGATIVE = 'O_NEGATIVE',
    AB_POSITIVE = 'AB_POSITIVE',
    AB_NEGATIVE = 'AB_NEGATIVE',
    DONT_KNOW = 'DONT_KNOW'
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

export interface Patient {
    id?: number;
    firstName: string;
    lastName: string;
    birthDate: string;
    gender: Gender;
    phoneNumber: string;
    bloodType: BloodType;
    allergies?: string[];
    chronicDiseases?: string[];
    address: Address;
    profileImage?: string;
}
