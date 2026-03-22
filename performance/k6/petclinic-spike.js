import http from 'k6/http';
import { check } from 'k6';

// Spike test = a quick traffic jump.
// Use it after load testing if you want to see how the app behaves on a sudden spike.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const SEARCH_LAST_NAMES = (__ENV.SEARCH_LAST_NAMES || ',Davis,Franklin,Black,Schroeder').split(',').map((value) => value.trim());
const OWNER_IDS = (__ENV.OWNER_IDS || '1,2,3,4,5,6,7,8,9,10').split(',').map((value) => Number(value.trim()));
const PET_TARGETS = (__ENV.PET_TARGETS || '1:1,6:7,6:8').split(',').map((value) => {
	const parts = value.split(':');
	return {
		ownerId: Number(parts[0]),
		petId: Number(parts[1]),
	};
});

const P95_MS = Number(__ENV.P95_MS || 1000);
const WARMUP_DURATION = __ENV.WARMUP_DURATION || '20s';
const RAMP_UP_DURATION = __ENV.RAMP_UP_DURATION || '10s';
const SPIKE_DURATION = __ENV.SPIKE_DURATION || '90s';
const COOLDOWN_DURATION = __ENV.COOLDOWN_DURATION || '20s';
const PRE_ALLOCATED_VUS = Number(__ENV.PRE_ALLOCATED_VUS || 80);
const MAX_VUS = Number(__ENV.MAX_VUS || 400);

export const options = {
	scenarios: {
		owners_search: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.OWNERS_SEARCH_START_RATE || 5),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: WARMUP_DURATION, target: Number(__ENV.OWNERS_SEARCH_START_RATE || 5) },
				{ duration: RAMP_UP_DURATION, target: Number(__ENV.OWNERS_SEARCH_TARGET_RATE || 120) },
				{ duration: SPIKE_DURATION, target: Number(__ENV.OWNERS_SEARCH_TARGET_RATE || 120) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'ownersSearch',
		},
		owner_details: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.OWNER_DETAILS_START_RATE || 5),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: WARMUP_DURATION, target: Number(__ENV.OWNER_DETAILS_START_RATE || 5) },
				{ duration: RAMP_UP_DURATION, target: Number(__ENV.OWNER_DETAILS_TARGET_RATE || 90) },
				{ duration: SPIKE_DURATION, target: Number(__ENV.OWNER_DETAILS_TARGET_RATE || 90) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'ownerDetails',
		},
		pet_edit_form: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.PET_EDIT_FORM_START_RATE || 2),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: WARMUP_DURATION, target: Number(__ENV.PET_EDIT_FORM_START_RATE || 2) },
				{ duration: RAMP_UP_DURATION, target: Number(__ENV.PET_EDIT_FORM_TARGET_RATE || 35) },
				{ duration: SPIKE_DURATION, target: Number(__ENV.PET_EDIT_FORM_TARGET_RATE || 35) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'petEditForm',
		},
		visit_create_form: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.VISIT_CREATE_FORM_START_RATE || 2),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: WARMUP_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_START_RATE || 2) },
				{ duration: RAMP_UP_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_TARGET_RATE || 35) },
				{ duration: SPIKE_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_TARGET_RATE || 35) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'visitCreateForm',
		},
		vets_page: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.VETS_PAGE_START_RATE || 1),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: WARMUP_DURATION, target: Number(__ENV.VETS_PAGE_START_RATE || 1) },
				{ duration: RAMP_UP_DURATION, target: Number(__ENV.VETS_PAGE_TARGET_RATE || 15) },
				{ duration: SPIKE_DURATION, target: Number(__ENV.VETS_PAGE_TARGET_RATE || 15) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'vetsPage',
		},
	},
	thresholds: {
		http_req_failed: ['rate<0.02'],
		checks: ['rate>0.99'],
		http_req_duration: [`p(95)<${P95_MS}`],
	},
};

function checkPage(response, expectedText) {
	return check(response, {
		'status is 200': (value) => value.status === 200,
		[`body contains "${expectedText}"`]: (value) => value.body && value.body.includes(expectedText),
	});
}

function randomItem(values) {
	return values[Math.floor(Math.random() * values.length)];
}

function randomSearchLastName() {
	return randomItem(SEARCH_LAST_NAMES);
}

function randomOwnerId() {
	return randomItem(OWNER_IDS);
}

function randomPetTarget() {
	return randomItem(PET_TARGETS);
}

export function ownersSearch() {
	const response = http.get(`${BASE_URL}/owners?lastName=${encodeURIComponent(randomSearchLastName())}`, {
		tags: { name: 'owners_search' },
	});

	check(response, {
		'status is 200': (value) => value.status === 200,
		'owners search returns list or owner page': (value) => value.body
			&& (value.body.includes('id="owners"') || value.body.includes('Owner Information')),
	});
}

export function ownerDetails() {
	const response = http.get(`${BASE_URL}/owners/${randomOwnerId()}`, {
		tags: { name: 'owner_details' },
	});
	checkPage(response, 'Owner Information');
}

export function petEditForm() {
	const target = randomPetTarget();
	const response = http.get(`${BASE_URL}/owners/${target.ownerId}/pets/${target.petId}/edit`, {
		tags: { name: 'pet_edit_form' },
	});
	checkPage(response, 'Update Pet');
}

export function visitCreateForm() {
	const target = randomPetTarget();
	const response = http.get(`${BASE_URL}/owners/${target.ownerId}/pets/${target.petId}/visits/new`, {
		tags: { name: 'visit_create_form' },
	});
	checkPage(response, 'Previous Visits');
}

export function vetsPage() {
	const response = http.get(`${BASE_URL}/vets.html`, {
		tags: { name: 'vets_page' },
	});
	checkPage(response, 'id="vets"');
}
