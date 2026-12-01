'use strict';

var fs = require('fs');
var path = require('path');
var childProcess = require('child_process');

var root = path.resolve(__dirname, '../../..');

// Both the source and the published webpack bundle must behave the same.
var targets = [
    { label: 'src/index.js', file: path.join(root, 'src/index.js') },
    { label: 'dist/underscore.assert.js', file: path.join(root, 'dist/underscore.assert.js') },
    { label: 'dist/underscore.assert.min.js', file: path.join(root, 'dist/underscore.assert.min.js') }
];

// Run the check in a fresh Node process, so other specs cannot pollute globals.
function inspectInFreshProcess(file) {
    var script = [
        'var before = {',
        '    errorCtor: Error.prototype.constructor,',
        '    errorKeys: Object.getOwnPropertyNames(Error.prototype).sort().join(","),',
        '    typeErrorCtor: TypeError.prototype.constructor',
        '};',
        'var assert = require(' + JSON.stringify(file) + ');',
        'var AssertionError = assert.ErrorConstructor;',
        'var caught;',
        'try { assert(false, "boom"); } catch (e) { caught = e; }',
        'var noMessage;',
        'try { assert(0); } catch (e) { noMessage = e; }',
        'process.stdout.write(JSON.stringify({',
        '    errorCtorUnchanged: Error.prototype.constructor === before.errorCtor,',
        '    errorKeysUnchanged: Object.getOwnPropertyNames(Error.prototype).sort().join(",") === before.errorKeys,',
        '    typeErrorCtorUnchanged: TypeError.prototype.constructor === before.typeErrorCtor,',
        '    newErrorCtorIsError: new Error().constructor === Error,',
        '    typeErrorIsAssertionError: new TypeError() instanceof AssertionError,',
        '    errorIsAssertionError: new Error() instanceof AssertionError,',
        '    instanceOfError: caught instanceof Error,',
        '    instanceOfAssertionError: caught instanceof AssertionError,',
        '    ctorIsAssertionError: caught.constructor === AssertionError,',
        '    name: caught.name,',
        '    message: caught.message,',
        '    string: String(caught),',
        '    stackType: typeof caught.stack,',
        '    stackHead: String(caught.stack).split("\\n")[0],',
        '    stackHasFrames: /\\n\\s+at /.test(String(caught.stack)),',
        '    defaultMessage: noMessage.message',
        '}));'
    ].join('\n');

    var output = childProcess.execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' });
    return JSON.parse(output);
}

targets.forEach(function (target) {
    describe('AssertionError (' + target.label + ')', function () {
        var result;

        beforeAll(function () {
            if (fs.existsSync(target.file)) {
                result = inspectInFreshProcess(target.file);
            }
        });

        beforeEach(function () {
            if (!result) {
                pending('Run `npm run build` first');
            }
        });

        it('should not modify Error.prototype on require', function () {
            expect(result.errorCtorUnchanged).toBe(true);
            expect(result.errorKeysUnchanged).toBe(true);
            expect(result.typeErrorCtorUnchanged).toBe(true);
            expect(result.newErrorCtorIsError).toBe(true);
        });

        it('should not match other errors with instanceof', function () {
            expect(result.typeErrorIsAssertionError).toBe(false);
            expect(result.errorIsAssertionError).toBe(false);
        });

        it('should be a regular subclass of Error', function () {
            expect(result.instanceOfError).toBe(true);
            expect(result.instanceOfAssertionError).toBe(true);
            expect(result.ctorIsAssertionError).toBe(true);
        });

        it('should have name, message and stack', function () {
            expect(result.name).toBe('AssertionError');
            expect(result.message).toBe('boom');
            expect(result.string).toBe('AssertionError: boom');
            expect(result.stackType).toBe('string');
            expect(result.stackHead).toBe('AssertionError: boom');
            expect(result.stackHasFrames).toBe(true);
        });

        it('should use the name as the default message', function () {
            expect(result.defaultMessage).toBe('AssertionError');
        });
    });
});
