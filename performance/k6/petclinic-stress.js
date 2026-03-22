import http from 'k6/http';
import { check } from 'k6';

// Stress test = a gradual increase in concurrent users.
// Use it to find the point where latency and errors start to grow.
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

const P95_MS = Number(__ENV.P95_MS || 1500);
const STAGE_DURATION = __ENV.STAGE_DURATION || '2m';
const COOLDOWN_DURATION = __ENV.COOLDOWN_DURATION || '30s';
const PRE_ALLOCATED_VUS = Number(__ENV.PRE_ALLOCATED_VUS || 120);
const MAX_VUS = Number(__ENV.MAX_VUS || 600);

export const options = {
	scenarios: {
		owners_search: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.OWNERS_SEARCH_STAGE_1 || 30),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNERS_SEARCH_STAGE_1 || 30) },
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNERS_SEARCH_STAGE_2 || 60) },
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNERS_SEARCH_STAGE_3 || 100) },
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNERS_SEARCH_STAGE_4 || 150) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'ownersSearch',
		},
		owner_details: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.OWNER_DETAILS_STAGE_1 || 20),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNER_DETAILS_STAGE_1 || 20) },
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNER_DETAILS_STAGE_2 || 40) },
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNER_DETAILS_STAGE_3 || 70) },
				{ duration: STAGE_DURATION, target: Number(__ENV.OWNER_DETAILS_STAGE_4 || 110) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'ownerDetails',
		},
		pet_edit_form: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.PET_EDIT_FORM_STAGE_1 || 8),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: STAGE_DURATION, target: Number(__ENV.PET_EDIT_FORM_STAGE_1 || 8) },
				{ duration: STAGE_DURATION, target: Number(__ENV.PET_EDIT_FORM_STAGE_2 || 15) },
				{ duration: STAGE_DURATION, target: Number(__ENV.PET_EDIT_FORM_STAGE_3 || 25) },
				{ duration: STAGE_DURATION, target: Number(__ENV.PET_EDIT_FORM_STAGE_4 || 35) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'petEditForm',
		},
		visit_create_form: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.VISIT_CREATE_FORM_STAGE_1 || 8),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_STAGE_1 || 8) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_STAGE_2 || 15) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_STAGE_3 || 25) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_CREATE_FORM_STAGE_4 || 35) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'visitCreateForm',
		},
		vets_page: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.VETS_PAGE_STAGE_1 || 4),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: STAGE_DURATION, target: Number(__ENV.VETS_PAGE_STAGE_1 || 4) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VETS_PAGE_STAGE_2 || 6) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VETS_PAGE_STAGE_3 || 10) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VETS_PAGE_STAGE_4 || 15) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'vetsPage',
		},
		visit_booking: {
			executor: 'ramping-arrival-rate',
			startRate: Number(__ENV.VISIT_BOOKING_STAGE_1 || 2),
			timeUnit: '1s',
			preAllocatedVUs: PRE_ALLOCATED_VUS,
			maxVUs: MAX_VUS,
			stages: [
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_BOOKING_STAGE_1 || 2) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_BOOKING_STAGE_2 || 4) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_BOOKING_STAGE_3 || 8) },
				{ duration: STAGE_DURATION, target: Number(__ENV.VISIT_BOOKING_STAGE_4 || 12) },
				{ duration: COOLDOWN_DURATION, target: 0 },
			],
			exec: 'visitBooking',
		},
	},
	thresholds: {
		http_req_failed: ['rate<0.05'],
		checks: ['rate>0.98'],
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

function uniqueSuffix() {
	return `${__VU}-${__ITER}-${Date.now()}`;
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

export function visitBooking() {
	const target = randomPetTarget();
	const response = http.post(`${BASE_URL}/owners/${target.ownerId}/pets/${target.petId}/visits/new`, {
		date: new Date().toISOString().slice(0, 10),
		description: `k6-visit-${uniqueSuffix()}`,
	}, {
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
		},
		tags: { name: 'visit_booking' },
	});

	checkPage(response, 'Your visit has been booked');
}
