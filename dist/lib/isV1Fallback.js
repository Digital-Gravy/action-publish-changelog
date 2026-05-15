"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isV1Fallback = isV1Fallback;
function isV1Fallback(body) {
    return body.startsWith('<details');
}
