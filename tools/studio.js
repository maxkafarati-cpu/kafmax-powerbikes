import * as THREE from 'three';
import { Film } from './film.js';
import { buildBike, buildRider } from './bike.js';
import { Ride } from './ride.js';
import * as sets from './sets.js';
import * as photos from './photos.js';
Object.assign(window, { THREE, sets, photos, buildBike, buildRider, Ride, film: new Film(960, 540), ready: true });
