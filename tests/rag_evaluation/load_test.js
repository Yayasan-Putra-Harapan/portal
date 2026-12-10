import http from 'k6/http';
import { check, sleep } from 'k6';

// Jalankan: k6 run tests/rag_evaluation/load_test.js
// Bandingkan kondisi idle vs saat queue indexing aktif.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

export const options = {
    vus: 20,
    duration: '30s',
};

export default function () {
    const res = http.get(`${BASE_URL}/`);

    check(res, {
        'status halaman 200': (r) => r.status === 200,
        'waktu muat < 500ms': (r) => r.timings.duration < 500,
    });

    sleep(1);
}
