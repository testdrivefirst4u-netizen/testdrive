/**
 * India new-vehicle catalogue (cars, EVs, bikes, scooters, commercial).
 *
 * Prices are APPROXIMATE ex-showroom ranges in ₹ lakh (1 Cr = 100 L), compiled
 * mid-2026. They are starting data only: every row is imported as DRAFT and
 * must be checked (price, variants, photos) in the admin before publishing.
 *
 * Row: [model, category, fuel, minLakh, maxLakh, opts?]
 *   category must match an existing Category.name
 *   opts.p = popular, opts.s = seats, opts.t = transmission
 */
export type Opts = { p?: boolean; s?: number; t?: string };
export type Row = [string, string, string, number, number, Opts?];
export type Section = "CAR" | "EV" | "BIKE" | "SCOOTER" | "COMMERCIAL";

const MT_AT = "Manual / Automatic";

export const catalogue: Record<Section, Record<string, Row[]>> = {
  CAR: {
    "Maruti Suzuki": [
      ["Alto K10", "Hatchback", "Petrol / CNG", 3.7, 5.45, { s: 4 }],
      ["S-Presso", "Hatchback", "Petrol / CNG", 3.5, 5.25],
      ["Celerio", "Hatchback", "Petrol / CNG", 4.7, 7.05],
      ["Wagon R", "Hatchback", "Petrol / CNG", 5.0, 6.9, { p: true }],
      ["Swift", "Hatchback", "Petrol / CNG", 6.5, 9.6, { p: true }],
      ["Dzire", "Sedan", "Petrol / CNG", 6.8, 10.2, { p: true }],
      ["Ignis", "Hatchback", "Petrol", 5.5, 8.1],
      ["Brezza", "SUV", "Petrol / CNG", 8.7, 14.1, { p: true }],
      ["Victoris", "SUV", "Petrol / CNG / Hybrid", 10.5, 19.99],
      ["Ertiga", "MUV", "Petrol / CNG", 8.8, 13.0, { p: true, s: 7 }],
      ["Eeco", "MUV", "Petrol / CNG", 5.3, 6.6, { s: 7 }],
    ],
    Hyundai: [
      ["Tucson", "SUV", "Petrol / Diesel", 29.3, 36.0],
    ],
    TATA: [
      ["Tiago", "Hatchback", "Petrol / CNG", 5.0, 8.5, { p: true }],
      ["Tigor", "Sedan", "Petrol / CNG", 6.0, 9.5],
      ["Altroz", "Hatchback", "Petrol / Diesel / CNG", 6.9, 11.5],
      ["Punch", "SUV", "Petrol / CNG", 6.0, 10.3, { p: true }],
      ["Nexon", "SUV", "Petrol / Diesel / CNG", 8.0, 15.6, { p: true }],
      ["Curvv", "SUV", "Petrol / Diesel", 10.0, 19.5],
      ["Harrier", "SUV", "Diesel", 15.0, 26.5],
      ["Safari", "SUV", "Diesel", 15.5, 27.3, { s: 7 }],
      ["Sierra", "SUV", "Petrol / Diesel", 11.5, 21.0],
    ],
    Mahindra: [
      ["Bolero", "SUV", "Diesel", 9.8, 10.9, { s: 7 }],
      ["Bolero Neo", "SUV", "Diesel", 9.0, 11.0, { s: 7 }],
      ["Thar", "SUV", "Petrol / Diesel", 11.5, 17.6, { s: 4 }],
      ["Thar Roxx", "SUV", "Petrol / Diesel", 12.9, 23.1, { p: true }],
      ["XUV 3XO", "SUV", "Petrol / Diesel", 7.3, 14.4, { p: true }],
      ["Scorpio Classic", "SUV", "Diesel", 13.6, 17.4, { s: 7 }],
      ["Scorpio N", "SUV", "Petrol / Diesel", 13.6, 24.9, { p: true, s: 7 }],
      ["XUV700", "SUV", "Petrol / Diesel", 13.7, 25.5, { p: true, s: 7 }],
    ],
    Kia: [
      ["Sonet", "SUV", "Petrol / Diesel", 8.0, 15.7, { p: true }],
      ["Syros", "SUV", "Petrol / Diesel", 9.0, 17.8],
      ["Seltos", "SUV", "Petrol / Diesel", 11.0, 20.5, { p: true }],
      ["Carens Clavis", "MUV", "Petrol / Diesel", 11.5, 21.5, { s: 7 }],
      ["Carnival", "MUV", "Diesel", 63.9, 63.9, { s: 7 }],
    ],
    Toyota: [
      ["Glanza", "Hatchback", "Petrol / CNG", 6.9, 10.0],
      ["Urban Cruiser Taisor", "SUV", "Petrol / CNG", 7.7, 13.0],
      ["Rumion", "MUV", "Petrol / CNG", 10.5, 13.8, { s: 7 }],
      ["Urban Cruiser Hyryder", "SUV", "Petrol / CNG / Hybrid", 11.3, 20.2, { p: true }],
      ["Innova Crysta", "MUV", "Diesel", 19.9, 26.8, { s: 7 }],
      ["Innova Hycross", "MUV", "Petrol / Hybrid", 19.9, 32.0, { p: true, s: 7 }],
      ["Fortuner", "SUV", "Petrol / Diesel", 33.8, 51.9, { p: true, s: 7 }],
      ["Hilux", "SUV", "Diesel", 30.4, 37.9],
      ["Camry", "Sedan", "Hybrid", 48.0, 48.0],
      ["Vellfire", "Luxury Car", "Hybrid", 120.0, 130.0, { s: 7 }],
      ["Land Cruiser 300", "Luxury Car", "Diesel", 210.0, 210.0, { s: 7 }],
    ],
    Honda: [
      ["Amaze", "Sedan", "Petrol", 7.2, 10.0],
      ["City", "Sedan", "Petrol", 12.3, 16.6, { p: true }],
      ["City e:HEV", "Sedan", "Hybrid", 19.5, 20.6],
      ["Elevate", "SUV", "Petrol", 11.9, 16.9],
    ],
    MG: [
      ["Astor", "SUV", "Petrol", 11.3, 17.6],
      ["Hector", "SUV", "Petrol / Diesel", 14.0, 22.9],
      ["Hector Plus", "SUV", "Petrol / Diesel", 17.3, 23.0, { s: 7 }],
      ["Gloster", "SUV", "Diesel", 39.6, 44.7, { s: 7 }],
    ],
    Skoda: [
      ["Kylaq", "SUV", "Petrol", 7.9, 13.4],
      ["Kushaq", "SUV", "Petrol", 10.6, 18.4],
      ["Slavia", "Sedan", "Petrol", 10.3, 18.2],
      ["Kodiaq", "SUV", "Petrol", 46.9, 48.7, { s: 7 }],
      ["Octavia RS", "Sedan", "Petrol", 49.99, 49.99],
    ],
    Volkswagen: [
      ["Virtus", "Sedan", "Petrol", 11.6, 19.2],
      ["Taigun", "SUV", "Petrol", 11.8, 19.2],
      ["Tiguan R-Line", "SUV", "Petrol", 49.0, 49.0],
      ["Golf GTI", "Hatchback", "Petrol", 53.0, 53.0],
    ],
    Renault: [
      ["Kwid", "Hatchback", "Petrol", 4.7, 6.5],
      ["Triber", "MUV", "Petrol", 6.1, 8.9, { s: 7 }],
      ["Kiger", "SUV", "Petrol", 6.3, 11.3],
    ],
    Nissan: [
      ["Magnite", "SUV", "Petrol / CNG", 6.1, 11.8],
      ["X-Trail", "SUV", "Petrol", 49.9, 49.9, { s: 7 }],
    ],
    Citroen: [
      ["C3", "Hatchback", "Petrol", 6.2, 10.2],
      ["Basalt", "SUV", "Petrol", 8.3, 14.1],
      ["Aircross", "SUV", "Petrol", 8.6, 14.6, { s: 7 }],
      ["C5 Aircross", "SUV", "Diesel", 39.99, 39.99],
    ],
    Jeep: [
      ["Compass", "SUV", "Diesel", 18.99, 32.4],
      ["Meridian", "SUV", "Diesel", 24.99, 38.5, { s: 7 }],
      ["Wrangler", "SUV", "Petrol", 67.6, 73.2],
      ["Grand Cherokee", "Luxury Car", "Petrol", 67.5, 67.5],
    ],
    "Mercedes-Benz": [
      ["C-Class", "Luxury Car", "Petrol / Diesel", 59.4, 66.0],
      ["E-Class LWB", "Luxury Car", "Petrol / Diesel", 78.5, 92.5],
      ["S-Class", "Luxury Car", "Petrol / Diesel", 180.0, 190.0],
      ["GLA", "Luxury Car", "Petrol / Diesel", 50.8, 56.9],
      ["GLC", "Luxury Car", "Petrol / Diesel", 76.8, 77.8],
      ["GLE", "Luxury Car", "Petrol / Diesel", 100.0, 130.0],
      ["GLS", "Luxury Car", "Petrol / Diesel", 130.0, 140.0, { s: 7 }],
      ["G-Class", "Luxury Car", "Petrol / Diesel", 255.0, 400.0],
    ],
    BMW: [
      ["2 Series Gran Coupe", "Luxury Car", "Petrol / Diesel", 46.9, 46.9],
      ["3 Series LWB", "Luxury Car", "Petrol / Diesel", 62.6, 62.6],
      ["5 Series LWB", "Luxury Car", "Petrol", 72.9, 72.9],
      ["7 Series", "Luxury Car", "Petrol / Diesel", 180.0, 185.0],
      ["X1", "Luxury Car", "Petrol / Diesel", 50.6, 52.5],
      ["X3", "Luxury Car", "Petrol / Diesel", 75.8, 77.8],
      ["X5", "Luxury Car", "Petrol / Diesel", 97.0, 110.0],
      ["X7", "Luxury Car", "Petrol / Diesel", 130.0, 140.0, { s: 7 }],
      ["Z4", "Luxury Car", "Petrol", 92.9, 92.9, { s: 2 }],
    ],
    AUDI: [
      ["A4", "Luxury Car", "Petrol", 46.0, 54.6],
      ["A6", "Luxury Car", "Petrol", 65.7, 72.1],
      ["Q3", "Luxury Car", "Petrol", 44.9, 55.6],
      ["Q5", "Luxury Car", "Petrol", 66.0, 73.8],
      ["Q7", "Luxury Car", "Petrol", 88.7, 97.8, { s: 7 }],
      ["Q8", "Luxury Car", "Petrol", 117.0, 117.0],
    ],
    Volvo: [
      ["XC60", "Luxury Car", "Petrol / Hybrid", 68.9, 68.9],
      ["XC90", "Luxury Car", "Petrol / Hybrid", 103.0, 103.0, { s: 7 }],
    ],
    "Land Rover": [
      ["Defender", "Luxury Car", "Petrol / Diesel", 104.0, 279.0],
      ["Discovery Sport", "Luxury Car", "Petrol / Diesel", 67.9, 67.9, { s: 7 }],
      ["Range Rover Evoque", "Luxury Car", "Petrol / Diesel", 69.5, 69.5],
      ["Range Rover Velar", "Luxury Car", "Petrol / Diesel", 87.9, 87.9],
      ["Range Rover Sport", "Luxury Car", "Petrol / Diesel", 145.0, 200.0],
      ["Range Rover", "Luxury Car", "Petrol / Diesel", 240.0, 498.0],
    ],
    Lexus: [
      ["ES", "Luxury Car", "Hybrid", 64.0, 69.7],
      ["NX", "Luxury Car", "Hybrid", 68.0, 74.9],
      ["RX", "Luxury Car", "Hybrid", 99.0, 118.0],
      ["LM", "Luxury Car", "Hybrid", 200.0, 250.0],
      ["LX", "Luxury Car", "Diesel", 284.0, 284.0, { s: 7 }],
    ],
    Porsche: [
      ["Macan", "Luxury Car", "Petrol", 96.0, 150.0],
      ["Cayenne", "Luxury Car", "Petrol", 142.0, 200.0],
      ["911", "Luxury Car", "Petrol", 199.0, 400.0, { s: 4 }],
    ],
    Mini: [
      ["Cooper S", "Hatchback", "Petrol", 44.9, 44.9, { s: 4 }],
    ],
  },

  EV: {
    "Maruti Suzuki": [],
    Hyundai: [],
    TATA: [
      ["Tiago EV", "Electric Car", "Electric", 8.0, 11.1, { p: true, t: "Automatic" }],
      ["Punch EV", "Electric Car", "Electric", 10.0, 14.4, { t: "Automatic" }],
      ["Nexon EV", "Electric Car", "Electric", 12.5, 17.2, { p: true, t: "Automatic" }],
      ["Curvv EV", "Electric Car", "Electric", 17.5, 22.2, { t: "Automatic" }],
      ["Harrier EV", "Electric Car", "Electric", 21.5, 30.2, { t: "Automatic" }],
    ],
    Mahindra: [
      ["BE 6", "Electric Car", "Electric", 18.9, 26.9, { p: true, t: "Automatic" }],
      ["XEV 9e", "Electric Car", "Electric", 21.9, 31.3, { t: "Automatic" }],
    ],
    Kia: [
      ["Carens Clavis EV", "Electric Car", "Electric", 17.99, 24.49, { s: 7, t: "Automatic" }],
      ["EV6", "Electric Car", "Electric", 65.9, 65.9, { t: "Automatic" }],
      ["EV9", "Electric Car", "Electric", 130.0, 130.0, { s: 6, t: "Automatic" }],
    ],
    MG: [
      ["Comet EV", "Electric Car", "Electric", 7.4, 9.8, { s: 4, t: "Automatic" }],
      ["Windsor EV", "Electric Car", "Electric", 14.0, 18.4, { p: true, t: "Automatic" }],
      ["ZS EV", "Electric Car", "Electric", 17.0, 20.5, { t: "Automatic" }],
      ["M9", "Electric Car", "Electric", 69.9, 69.9, { s: 7, t: "Automatic" }],
    ],
    Citroen: [
      ["eC3", "Electric Car", "Electric", 12.9, 13.5, { t: "Automatic" }],
    ],
    BYD: [
      ["Atto 3", "Electric Car", "Electric", 24.99, 33.99, { t: "Automatic" }],
      ["eMAX 7", "Electric Car", "Electric", 26.9, 29.9, { s: 7, t: "Automatic" }],
      ["Seal", "Electric Car", "Electric", 41.0, 53.0, { t: "Automatic" }],
      ["Sealion 7", "Electric Car", "Electric", 48.9, 54.9, { t: "Automatic" }],
    ],
    "Mercedes-Benz": [
      ["EQA", "Electric Car", "Electric", 66.0, 66.0, { t: "Automatic" }],
      ["EQB", "Electric Car", "Electric", 72.2, 72.2, { s: 7, t: "Automatic" }],
      ["EQS SUV", "Electric Car", "Electric", 130.0, 140.0, { t: "Automatic" }],
    ],
    BMW: [
      ["iX1 LWB", "Electric Car", "Electric", 49.0, 49.0, { t: "Automatic" }],
      ["i4", "Electric Car", "Electric", 72.5, 77.5, { t: "Automatic" }],
      ["iX", "Electric Car", "Electric", 140.0, 140.0, { t: "Automatic" }],
      ["i7", "Electric Car", "Electric", 200.0, 200.0, { t: "Automatic" }],
    ],
    AUDI: [
      ["Q8 e-tron", "Electric Car", "Electric", 115.0, 127.0, { t: "Automatic" }],
    ],
    Volvo: [
      ["EX30", "Electric Car", "Electric", 39.99, 39.99, { t: "Automatic" }],
      ["EX40", "Electric Car", "Electric", 56.1, 56.1, { t: "Automatic" }],
      ["EC40", "Electric Car", "Electric", 59.0, 59.0, { t: "Automatic" }],
    ],
    Porsche: [
      ["Macan Electric", "Electric Car", "Electric", 122.0, 122.0, { t: "Automatic" }],
      ["Taycan", "Electric Car", "Electric", 170.0, 270.0, { s: 4, t: "Automatic" }],
    ],
    Mini: [
      ["Countryman Electric", "Electric Car", "Electric", 54.9, 54.9, { t: "Automatic" }],
    ],
  },

  BIKE: {
    "Hero MotoCorp": [
      ["Splendor Plus", "Commuter", "Petrol", 0.74, 0.76, { p: true }],
      ["HF Deluxe", "Commuter", "Petrol", 0.56, 0.68],
      ["Glamour", "Commuter", "Petrol", 0.84, 0.89],
      ["Super Splendor XTEC", "Commuter", "Petrol", 0.83, 0.87],
      ["Xtreme 125R", "Commuter", "Petrol", 0.95, 1.0],
      ["Xtreme 160R 4V", "Sports Bike", "Petrol", 1.34, 1.48],
      ["Xpulse 200 4V", "Adventure", "Petrol", 1.46, 1.6],
      ["Mavrick 440", "Cruiser", "Petrol", 1.99, 2.25],
    ],
    Honda: [
      ["Shine 100", "Commuter", "Petrol", 0.66, 0.66],
      ["Shine 125", "Commuter", "Petrol", 0.8, 0.85, { p: true }],
      ["SP 125", "Commuter", "Petrol", 0.9, 1.0],
      ["Unicorn", "Commuter", "Petrol", 1.12, 1.12],
      ["Hornet 2.0", "Sports Bike", "Petrol", 1.57, 1.57],
      ["CB350 H'ness", "Cruiser", "Petrol", 2.1, 2.2],
      ["CB350RS", "Cruiser", "Petrol", 2.15, 2.15],
    ],
    TVS: [
      ["Raider 125", "Commuter", "Petrol", 0.85, 1.04, { p: true }],
      ["Star City Plus", "Commuter", "Petrol", 0.74, 0.74],
      ["Apache RTR 160 4V", "Sports Bike", "Petrol", 1.21, 1.4, { p: true }],
      ["Apache RTR 310", "Sports Bike", "Petrol", 2.4, 2.8],
      ["Apache RR 310", "Sports Bike", "Petrol", 2.75, 3.0],
      ["Ronin", "Cruiser", "Petrol", 1.35, 1.73],
    ],
    Bajaj: [
      ["Platina 100", "Commuter", "Petrol", 0.68, 0.68],
      ["Freedom 125", "Commuter", "CNG / Petrol", 0.9, 1.11],
      ["Pulsar 150", "Sports Bike", "Petrol", 1.13, 1.2, { p: true }],
      ["Pulsar N160", "Sports Bike", "Petrol", 1.26, 1.36],
      ["Pulsar NS200", "Sports Bike", "Petrol", 1.6, 1.6],
      ["Pulsar N250", "Sports Bike", "Petrol", 1.4, 1.4],
      ["Pulsar NS400Z", "Sports Bike", "Petrol", 1.85, 1.85],
      ["Dominar 400", "Adventure", "Petrol", 2.38, 2.38],
      ["Avenger Cruise 220", "Cruiser", "Petrol", 1.45, 1.45],
    ],
    "Royal Enfield": [
      ["Hunter 350", "Cruiser", "Petrol", 1.38, 1.66, { p: true }],
      ["Classic 350", "Cruiser", "Petrol", 1.97, 2.34, { p: true }],
      ["Bullet 350", "Cruiser", "Petrol", 1.75, 2.2],
      ["Meteor 350", "Cruiser", "Petrol", 2.05, 2.3],
      ["Himalayan 450", "Adventure", "Petrol", 2.85, 2.98],
      ["Guerrilla 450", "Sports Bike", "Petrol", 2.39, 2.54],
      ["Scram 440", "Adventure", "Petrol", 2.08, 2.15],
      ["Interceptor 650", "Cruiser", "Petrol", 3.03, 3.31],
      ["Continental GT 650", "Sports Bike", "Petrol", 3.19, 3.45],
      ["Super Meteor 650", "Cruiser", "Petrol", 3.64, 3.94],
      ["Shotgun 650", "Cruiser", "Petrol", 3.59, 3.59],
      ["Classic 650", "Cruiser", "Petrol", 3.37, 3.5],
    ],
    Yamaha: [
      ["FZ-S Fi", "Commuter", "Petrol", 1.2, 1.3],
      ["FZ-X", "Commuter", "Petrol", 1.37, 1.37],
      ["MT-15 V2", "Sports Bike", "Petrol", 1.68, 1.73],
      ["R15 V4", "Sports Bike", "Petrol", 1.81, 2.0, { p: true }],
    ],
    Suzuki: [
      ["Gixxer", "Sports Bike", "Petrol", 1.38, 1.38],
      ["Gixxer SF 250", "Sports Bike", "Petrol", 1.9, 1.9],
      ["V-Strom SX", "Adventure", "Petrol", 2.16, 2.16],
    ],
    KTM: [
      ["200 Duke", "Sports Bike", "Petrol", 1.98, 1.98],
      ["250 Duke", "Sports Bike", "Petrol", 2.3, 2.3],
      ["390 Duke", "Sports Bike", "Petrol", 2.95, 2.95, { p: true }],
      ["RC 390", "Sports Bike", "Petrol", 3.18, 3.18],
      ["390 Adventure", "Adventure", "Petrol", 3.68, 3.68],
    ],
    Jawa: [
      ["Jawa 42", "Cruiser", "Petrol", 1.73, 1.99],
      ["Jawa 350", "Cruiser", "Petrol", 1.99, 2.2],
    ],
    Yezdi: [
      ["Roadster", "Cruiser", "Petrol", 2.1, 2.2],
      ["Adventure", "Adventure", "Petrol", 2.1, 2.2],
    ],
    "Ola Electric": [
      ["Roadster X", "Electric Bike", "Electric", 0.85, 1.1],
    ],
  },

  SCOOTER: {
    "Hero MotoCorp": [
      ["Destini 125", "Scooters", "Petrol", 0.8, 0.9],
      ["Xoom 110", "Scooters", "Petrol", 0.75, 0.83],
      ["Pleasure Plus", "Scooters", "Petrol", 0.7, 0.84],
      ["Vida V2", "Electric Scooter", "Electric", 0.74, 1.2],
    ],
    Honda: [
      ["Activa 110", "Scooters", "Petrol", 0.78, 0.92, { p: true }],
      ["Activa 125", "Scooters", "Petrol", 0.89, 0.94],
      ["Dio", "Scooters", "Petrol", 0.74, 0.74],
      ["Activa e", "Electric Scooter", "Electric", 1.17, 1.17],
    ],
    TVS: [
      ["Jupiter", "Scooters", "Petrol", 0.75, 0.9, { p: true }],
      ["Ntorq 125", "Scooters", "Petrol", 0.86, 1.08, { p: true }],
      ["iQube", "Electric Scooter", "Electric", 0.94, 1.6, { p: true }],
    ],
    Bajaj: [
      ["Chetak", "Electric Scooter", "Electric", 0.99, 1.5, { p: true }],
    ],
    Yamaha: [
      ["Aerox 155", "Scooters", "Petrol", 1.43, 1.53],
      ["RayZR 125", "Scooters", "Petrol / Hybrid", 0.84, 1.0],
      ["Fascino 125", "Scooters", "Petrol / Hybrid", 0.79, 0.97],
    ],
    Suzuki: [
      ["Access 125", "Scooters", "Petrol", 0.82, 0.94, { p: true }],
      ["Burgman Street 125", "Scooters", "Petrol", 0.93, 1.0],
      ["Avenis", "Scooters", "Petrol", 0.92, 0.92],
    ],
    "Ola Electric": [
      ["S1 X", "Electric Scooter", "Electric", 0.79, 1.08],
      ["S1 Pro", "Electric Scooter", "Electric", 1.35, 1.65, { p: true }],
    ],
    Ather: [
      ["Rizta", "Electric Scooter", "Electric", 1.0, 1.45, { p: true }],
      ["450X", "Electric Scooter", "Electric", 1.47, 1.97],
      ["450 Apex", "Electric Scooter", "Electric", 1.9, 1.9],
    ],
  },

  COMMERCIAL: {
    TATA: [
      ["Ace Gold", "Mini Truck", "Petrol / Diesel / CNG", 4.0, 5.0, { p: true }],
      ["Intra V30", "Pickup", "Diesel", 7.3, 8.0],
      ["Yodha", "Pickup", "Diesel", 9.0, 10.0],
      ["Winger", "Van", "Diesel", 14.0, 18.0],
    ],
    Mahindra: [
      ["Jeeto", "Mini Truck", "Diesel / CNG", 4.6, 5.8],
      ["Supro", "Mini Truck", "Diesel / CNG", 5.5, 6.6],
      ["Bolero Pik-Up", "Pickup", "Diesel", 8.8, 10.2, { p: true }],
      ["Bolero MaXX Pik-Up", "Pickup", "Diesel", 7.85, 10.5],
    ],
    "Maruti Suzuki": [
      ["Super Carry", "Mini Truck", "Petrol / CNG", 5.25, 6.4],
      ["Eeco Cargo", "Van", "Petrol / CNG", 5.4, 6.7],
    ],
    "Ashok Leyland": [
      ["Dost+", "Pickup", "Diesel", 7.75, 8.25, { p: true }],
      ["Bada Dost", "Pickup", "Diesel", 8.0, 10.0],
    ],
    Force: [
      ["Traveller", "Van", "Diesel", 14.0, 21.0],
      ["Urbania", "Van", "Diesel", 28.0, 32.0],
    ],
  },
};

/** Two-wheeler brand Honda shares the car brand "Honda"; Suzuki 2W is separate from Maruti Suzuki. */
export const brandMeta: Record<string, { country?: string }> = {
  "Maruti Suzuki": { country: "India" }, Hyundai: { country: "South Korea" }, TATA: { country: "India" },
  Mahindra: { country: "India" }, Kia: { country: "South Korea" }, Toyota: { country: "Japan" },
  Honda: { country: "Japan" }, MG: { country: "UK / China" }, Skoda: { country: "Czech Republic" },
  Volkswagen: { country: "Germany" }, Renault: { country: "France" }, Nissan: { country: "Japan" },
  Citroen: { country: "France" }, Jeep: { country: "USA" }, BYD: { country: "China" },
  "Mercedes-Benz": { country: "Germany" }, BMW: { country: "Germany" }, AUDI: { country: "Germany" },
  Volvo: { country: "Sweden" }, "Land Rover": { country: "UK" }, Lexus: { country: "Japan" },
  Porsche: { country: "Germany" }, Mini: { country: "UK" }, "Hero MotoCorp": { country: "India" },
  TVS: { country: "India" }, Bajaj: { country: "India" }, "Royal Enfield": { country: "India" },
  Yamaha: { country: "Japan" }, Suzuki: { country: "Japan" }, KTM: { country: "Austria" },
  Jawa: { country: "India" }, Yezdi: { country: "India" }, "Ola Electric": { country: "India" },
  Ather: { country: "India" }, "Ashok Leyland": { country: "India" }, Force: { country: "India" },
};

export { MT_AT };
