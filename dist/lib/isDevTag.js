"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDevTag = isDevTag;
function isDevTag(tag) {
    return /-dev-\d+$/.test(tag);
}
