import { z } from 'zod'

// --- Animal Data with Icons ---
export const animalsData = [
  { id: 'Dog', label: 'Dog', icon: '🐶' },
  { id: 'Cat', label: 'Cat', icon: '🐱' },
  { id: 'Cow', label: 'Cow', icon: '🐮' },
  { id: 'Horse', label: 'Horse', icon: '🐴' },
  { id: 'Sheep', label: 'Sheep', icon: '🐑' },
  { id: 'Goat', label: 'Goat', icon: '🐐' },
  { id: 'Pig', label: 'Pig', icon: '🐷' },
  { id: 'Rabbit', label: 'Rabbit', icon: '🐰' },
  { id: 'Chicken', label: 'Chicken', icon: '🐔' },
  { id: 'Duck', label: 'Duck', icon: '🦆' },
] as const

// --- Breeds Data ---
export const breedsByAnimal: Record<string, string[]> = {
  Dog: ['Labrador','Beagle','German Shepherd','Bulldog','Poodle','Chihuahua','Siberian Husky','Golden Retriever','Rottweiler','Dachshund','Border Collie','Shih Tzu','Corgi','Dalmatian','Akita','Boxer','Yorkshire Terrier','Pit Bull','Cocker Spaniel','Doberman Pinscher'],
  Cat: ['Siamese','Persian','Maine Coon','Bengal','Ragdoll','British Shorthair','Russian Blue','Sphynx','Abyssinian','Devon Rex','American Curl','Manx','Bombay','Scottish Fold','Burmese','Siberian'],
  Cow: ['Holstein','Jersey','Hereford','Angus','Brahman','Limousin','Red Angus','Guernsey','Brown Swiss','Simmental','Shorthorn','Belted Galloway','Ayrshire','Charolais','Red Poll','Dexter','Aberdeen Angus'],
  Horse: ['Thoroughbred','Arabian','Clydesdale','Appaloosa','Quarter Horse','Paint','Shetland Pony','Mustang','Percheron','Tennessee Walker','Welsh Pony','Morgan','Standardbred','Andalusian','Belgian','Tennessee Walking Horse','American Quarter','Shire'],
  Rabbit: ['Holland Lop','Mini Rex','English Angora','Himalayan','Flemish Giant','English Spot','Mini Lop','English Lop','Dutch'],
  Sheep: ['Merino','Suffolk','Dorper','Cheviot','Romney','Texel','Lincoln','Karakul','Corriedale','Southdown','Rambouillet','Hampshire','Dorset','Leicester Longwool','Blackface','Finnsheep','Tunis','Border Leicester'],
  Goat: ['Boer','Alpine','Nubian','Toggenburg','Kiko','LaMancha','Nigerian Dwarf','Angora','Saanen'],
  Pig: ['Yorkshire','Duroc','Berkshire','Tamworth','Poland China','Large White','Hampshire','Landrace','Pietrain','Chester White','Wessex Saddleback'],
  Chicken: ['Rhode Island Red','Leghorn','Plymouth Rock','Wyandotte','Orpington','Sussex','Brahma','Cochin'],
  Duck: ['Pekin','Mallard','Muscovy','Khaki Campbell','Indian Runner','Rouen','Swedish Blue'],
}

// --- Gender Data ---
export const genderData = [
  { id: 'Male', label: 'Male', icon: '♂️' },
  { id: 'Female', label: 'Female', icon: '♀️' },
] as const

// --- Symptoms Data ---
export const symptomsData = [
  { id: 'Fever', label: 'Fever', icon: '🌡️' },
  { id: 'Lethargy', label: 'Lethargy', icon: '😴' },
  { id: 'Appetite Loss', label: 'Appetite Loss', icon: '🍽️' },
  { id: 'Vomiting', label: 'Vomiting', icon: '🤢' },
  { id: 'Diarrhea', label: 'Diarrhea', icon: '💩' },
  { id: 'Coughing', label: 'Coughing', icon: '😷' },
  { id: 'Sneezing', label: 'Sneezing', icon: '🤧' },
  { id: 'Eye Discharge', label: 'Eye Discharge', icon: '👁️' },
  { id: 'Nasal Discharge', label: 'Nasal Discharge', icon: '👃' },
  { id: 'Labored Breathing', label: 'Labored Breathing', icon: '😮‍💨' },
  { id: 'Lameness', label: 'Lameness', icon: '🦵' },
  { id: 'Skin Lesions', label: 'Skin Lesions', icon: '🩹' },
  { id: 'Dehydration', label: 'Dehydration', icon: '💧' },
  { id: 'Weight Loss', label: 'Weight Loss', icon: '⚖️' },
  { id: 'Swollen Joints', label: 'Swollen Joints', icon: '🦴' },
  { id: 'Reduced Milk Yield', label: 'Reduced Milk Yield', icon: '🥛' },
  { id: 'Swollen Legs', label: 'Swollen Legs', icon: '🦿' },
  { id: 'Reduced Appetite', label: 'Reduced Appetite', icon: '🍴' },
] as const

export const symptomsWithNone = [
  { id: '', label: 'None', icon: '➖' },
  ...symptomsData,
]

// --- Duration Data ---
export const durationData = [
  { id: '1 day', label: '1 day', icon: '📅' },
  { id: '2 days', label: '2 days', icon: '📅' },
  { id: '3 days', label: '3 days', icon: '📅' },
  { id: '4 days', label: '4 days', icon: '📅' },
  { id: '5 days', label: '5 days', icon: '📅' },
  { id: '1 week', label: '1 week', icon: '🗓️' },
  { id: '2 weeks', label: '2 weeks', icon: '🗓️' },
] as const

// --- Clinical Signs Checkboxes ---
export const clinicalSigns = [
  { id: 'appetiteLoss', label: 'Appetite Loss' },
  { id: 'vomiting', label: 'Vomiting' },
  { id: 'diarrhea', label: 'Diarrhea' },
  { id: 'coughing', label: 'Coughing' },
  { id: 'laboredBreathing', label: 'Labored Breathing' },
  { id: 'lameness', label: 'Lameness' },
  { id: 'skinLesions', label: 'Skin Lesions' },
  { id: 'nasalDischarge', label: 'Nasal Discharge' },
  { id: 'eyeDischarge', label: 'Eye Discharge' },
  { id: 'dehydration', label: 'Dehydration' },
] as const

// --- Particle System ---
export const allAnimalEmojis = [
  '🐶','🐕','🦮','🐩',
  '🐱','🐈','😺','😸',
  '🐮','🐄','🐃',
  '🐴','🐎','🦄',
  '🐑','🐏',
  '🐐',
  '🐷','🐖','🐽',
  '🐰','🐇',
  '🐔','🐓','🐣','🐤',
  '🦆','🐥',
]

// --- Navigation Pages ---
export type PageId = 'home' | 'diagnosis' | 'history' | 'about' | 'login' | 'admin'

export const navItems: { id: PageId; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'diagnosis', label: 'Diagnosis', icon: 'stethoscope' },
  { id: 'history', label: 'History', icon: 'history' },
  { id: 'about', label: 'About', icon: 'info' },
  { id: 'login', label: 'Login', icon: 'user' },
]

// --- Zod Schema ---
export const diagnosisSchema = z.object({
  animalType: z.string().min(1, 'Please select an animal type'),
  breed: z.string().optional().default('Unknown'),
  age: z.coerce.number().min(0).max(30, 'Age must be 0-30'),
  gender: z.string().min(1, 'Please select a gender'),
  weight: z.coerce.number().positive('Enter a valid weight').max(1000),
  symptom1: z.string().min(1, 'Select at least one symptom'),
  symptom2: z.string().optional().default(''),
  symptom3: z.string().optional().default(''),
  symptom4: z.string().optional().default(''),
  duration: z.string().optional().default('3 days'),
  appetiteLoss: z.boolean().default(false),
  vomiting: z.boolean().default(false),
  diarrhea: z.boolean().default(false),
  coughing: z.boolean().default(false),
  laboredBreathing: z.boolean().default(false),
  lameness: z.boolean().default(false),
  skinLesions: z.boolean().default(false),
  nasalDischarge: z.boolean().default(false),
  eyeDischarge: z.boolean().default(false),
  dehydration: z.boolean().default(false),
  temperature: z.coerce.number().min(35).max(43).default(38.5),
  heartRate: z.coerce.number().min(30).max(250).optional(),
})

export type DiagnosisFormData = z.infer<typeof diagnosisSchema>

// --- API Types ---
export interface PredictionPayload {
  Animal_Type: string
  Breed: string
  Age: number
  Gender: string
  Weight: number
  Symptom_1: string
  Symptom_2: string
  Symptom_3: string
  Symptom_4: string
  Duration: string
  Appetite_Loss: string
  Vomiting: string
  Diarrhea: string
  Coughing: string
  Labored_Breathing: string
  Lameness: string
  Skin_Lesions: string
  Nasal_Discharge: string
  Eye_Discharge: string
  Body_Temperature: number
  Heart_Rate?: number
}

export interface TopPrediction {
  disease: string
  probability: number
}

export interface PredictionResult {
  predicted_disease: string
  confidence: number
  top_predictions: TopPrediction[]
}

export interface HistoryRecord {
  timestamp: string
  animal_type: string
  breed: string
  age: number
  predicted_disease: string
  confidence: number
}

export interface StatsData {
  total_predictions: number
  average_confidence: number
}

export interface UserData {
  name: string
  email: string
  picture: string
  token: string | null
  isAdmin?: boolean
}

export function formToPayload(data: DiagnosisFormData): PredictionPayload {
  return {
    Animal_Type: data.animalType,
    Breed: data.breed || 'Unknown',
    Age: data.age,
    Gender: data.gender,
    Weight: data.weight,
    Symptom_1: data.symptom1,
    Symptom_2: data.symptom2 || '',
    Symptom_3: data.symptom3 || '',
    Symptom_4: data.symptom4 || '',
    Duration: data.duration || '3 days',
    Appetite_Loss: data.appetiteLoss ? 'Yes' : 'No',
    Vomiting: data.vomiting ? 'Yes' : 'No',
    Diarrhea: data.diarrhea ? 'Yes' : 'No',
    Coughing: data.coughing ? 'Yes' : 'No',
    Labored_Breathing: data.laboredBreathing ? 'Yes' : 'No',
    Lameness: data.lameness ? 'Yes' : 'No',
    Skin_Lesions: data.skinLesions ? 'Yes' : 'No',
    Nasal_Discharge: data.nasalDischarge ? 'Yes' : 'No',
    Eye_Discharge: data.eyeDischarge ? 'Yes' : 'No',
    Body_Temperature: data.temperature,
    ...(data.heartRate !== undefined && { Heart_Rate: data.heartRate }),
  }
}
