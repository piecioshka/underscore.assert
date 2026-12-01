/**
 * @author $AUTHOR$
 * @name $NAME$
 * @description $DESCRIPTION$
 * @version $VERSION$
 * @license $LICENSE$
 * @example
 *   // nothing happened ...
 *   _.assert(true, 'True must be truly value');
 *
 *   // throws AssertionError with message
 *   _.assert(typeof Object === 'number', 'Global value *Object* should be fn');
 */

'use strict';

/**
 * Custom error constructor, a regular subclass of `Error`.
 * Written in ES5 on purpose, so the webpack 1 bundle stays parseable.
 *
 * @constructor
 * @param {string} [message]
 */
function AssertionError(message) {
    if (!(this instanceof AssertionError)) {
        return new AssertionError(message);
    }

    this.message = (message || 'AssertionError');

    if (typeof Error.captureStackTrace === 'function') {
        // Stack starts with "AssertionError: <message>" and skips this frame.
        Error.captureStackTrace(this, AssertionError);
    } else {
        var stack = new Error(this.message).stack;

        if (stack) {
            this.stack = stack.replace(/^Error/, this.name);
        }
    }
}

// Own prototype object, so the global `Error.prototype` stays untouched.
AssertionError.prototype = Object.create(Error.prototype, {
    constructor: {
        value: AssertionError,
        writable: true,
        configurable: true
    },
    name: {
        value: 'AssertionError',
        writable: true,
        configurable: true
    }
});

/**
 * Check first param for `true`.
 * When first param is `false` value, throw `AssertionError`.
 *
 * @param {boolean} condition
 * @param {string} [message]
 * @throws When condition will be falsy value.
 */
function assert(condition, message) {
    if (!condition) {
        throw new assert.ErrorConstructor(message);
    }
}

// Set reference to constructor of error which will throw on failed.
assert.ErrorConstructor = AssertionError;

module.exports = assert;
