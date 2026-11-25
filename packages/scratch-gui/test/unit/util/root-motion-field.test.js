import {
    localizedLabel,
    localizedText,
    normalizeDirectValue,
    quantize,
    registerLoadedRootMotionFields,
    registerRootMotionField,
    registerRootMotionFieldFromEvent,
    valueFromAnglePosition,
    valueFromLinearPosition
} from '../../../src/lib/root-motion-field';

describe('Root motion picker', () => {
    test('maps horizontal drag positions into constrained motion values', () => {
        expect(valueFromLinearPosition(10, 10, 200, -100, 100, 1)).toBe(-100);
        expect(valueFromLinearPosition(110, 10, 200, -100, 100, 1)).toBe(0);
        expect(valueFromLinearPosition(210, 10, 200, -100, 100, 1)).toBe(100);
        expect(valueFromLinearPosition(310, 10, 200, -100, 100, 1)).toBe(100);
    });

    test('snaps distances and angles to classroom-friendly increments', () => {
        expect(quantize(94, -500, 500, 10)).toBe(90);
        expect(quantize(-96, -500, 500, 10)).toBe(-100);
        expect(quantize(183, -180, 180, 5)).toBe(180);
    });

    test('keeps precise direct input while constraining it to a safe range', () => {
        expect(normalizeDirectValue('126.2', -500, 500)).toBe(126.2);
        expect(normalizeDirectValue('-68,5', -180, 180)).toBe(-68.5);
        expect(normalizeDirectValue('900', -500, 500)).toBe(500);
        expect(normalizeDirectValue('-', -500, 500)).toBeNull();
        expect(normalizeDirectValue('not a number', -500, 500)).toBeNull();
    });

    test('maps circular drag positions to signed clockwise angles', () => {
        expect(valueFromAnglePosition(100, 0, 100, 100, -180, 180, 5)).toBe(0);
        expect(valueFromAnglePosition(200, 100, 100, 100, -180, 180, 5)).toBe(90);
        expect(valueFromAnglePosition(0, 100, 100, 100, -180, 180, 5)).toBe(-90);
        expect(valueFromAnglePosition(100, 200, 100, 100, -180, 180, 5)).toBe(180);
    });

    test('registers only declarative Root motion picker fields', () => {
        const register = jest.fn();
        const ScratchBlocks = {Field: {register}, FieldNumber: function FieldNumber () {}};

        expect(registerRootMotionField(ScratchBlocks, 'field_other', {type: 'other'})).toBe(false);
        expect(register).not.toHaveBeenCalled();
    });

    test('registers runtime object payloads and VM two-argument field events', () => {
        const register = jest.fn();
        const ScratchBlocks = {Field: {register}, FieldNumber: function FieldNumber () {}};
        const implementation = {type: 'root-motion-picker', mode: 'distance', min: 0, max: 100};

        expect(registerRootMotionFieldFromEvent(ScratchBlocks, {
            name: 'field_irobotRoot_root-distance',
            implementation
        })).toBe(true);
        expect(register).toHaveBeenCalledWith(
            'field_irobotRoot_root-distance',
            expect.any(Function)
        );

        expect(registerRootMotionFieldFromEvent(
            ScratchBlocks,
            'field_irobotRoot_root-distance',
            implementation
        )).toBe(true);
        expect(register).toHaveBeenCalledTimes(2);
    });

    test('restores pickers when extension-field events fired before the workspace mounted', () => {
        const register = jest.fn();
        const ScratchBlocks = {Field: {register}, FieldNumber: function FieldNumber () {}};
        const runtime = {
            _blockInfo: [{
                id: 'irobotRoot',
                customFieldTypes: {
                    'root-motor-left': {
                        extendedName: 'irobotRoot_root-motor-left',
                        fieldImplementation: {type: 'root-motion-picker', mode: 'motor'}
                    },
                    'other-field': {
                        extendedName: 'irobotRoot_other-field',
                        fieldImplementation: {type: 'other'}
                    }
                }
            }]
        };

        expect(registerLoadedRootMotionFields(ScratchBlocks, runtime)).toBe(1);
        expect(register).toHaveBeenCalledWith(
            'field_irobotRoot_root-motor-left',
            expect.any(Function)
        );
    });

    test('opens a registered picker with precise input, keypad and current locale', () => {
        const content = document.createElement('div');
        const register = jest.fn();
        const FieldNumber = function (value) {
            this.value_ = String(value);
        };
        FieldNumber.prototype.showEditor_ = jest.fn();
        FieldNumber.prototype.getValue = function () {
            return this.value_;
        };
        FieldNumber.prototype.setValue = function (value) {
            this.value_ = value;
        };
        const ScratchBlocks = {
            Field: {register},
            FieldNumber,
            FieldTextInput: {htmlInput_: document.createElement('input')},
            DropDownDiv: {
                hideWithoutAnimation: jest.fn(),
                clearContent: () => {
                    content.innerHTML = '';
                },
                getContentDiv: () => content,
                setColour: jest.fn(),
                setCategory: jest.fn(),
                showPositionedByBlock: jest.fn()
            }
        };
        let locale = 'ja';
        expect(registerRootMotionField(ScratchBlocks, 'root-distance', {
            type: 'root-motion-picker',
            mode: 'distance',
            min: -500,
            max: 500,
            step: 10,
            labels: {'en': 'Travel distance', 'ja': '移動する距離', 'ja-Hira': 'すすむきょり'}
        }, () => locale)).toBe(true);
        const Field = register.mock.calls[0][1];
        const field = new Field(100);
        field.sourceBlock_ = {
            getColour: () => '#59b48c', getColourTertiary: () => '#39846c', getCategory: () => 'irobotRoot'
        };
        field.showEditor_();
        expect(content.getAttribute('aria-label')).toBe('移動する距離');
        const input = content.querySelector('input');
        input.value = '126.2';
        input.dispatchEvent(new Event('input'));
        expect(field.getValue()).toBe('126.2');
        const toggle = content.querySelector('button');
        toggle.click();
        expect(content.querySelector('[role="group"]').hidden).toBe(false);
        const sign = [...content.querySelectorAll('button')].find(button => button.textContent === '±');
        sign.click();
        expect(field.getValue()).toBe('-126.2');
        locale = 'ja-Hira';
        field.showEditor_();
        expect(content.getAttribute('aria-label')).toBe('すすむきょり');
        expect(content.querySelector('input').value).toBe('-126.2');
    });

    test('uses dedicated hiragana labels for the ja-Hira locale', () => {
        const previousLanguage = document.documentElement.lang;
        document.documentElement.lang = 'ja-Hira';
        try {
            expect(localizedLabel({
                labels: {'en': 'Turn angle', 'ja': '回転する角度', 'ja-Hira': 'まわるかくど'}
            })).toBe('まわるかくど');
            expect(localizedText('Done', '完了', 'かんりょう')).toBe('かんりょう');
        } finally {
            document.documentElement.lang = previousLanguage;
        }
    });

    test('uses the current Scratch locale instead of a stale browser language', () => {
        const previousLanguage = document.documentElement.lang;
        document.documentElement.lang = 'ja';
        let locale = 'en';
        const options = {
            getLocale: () => locale,
            labels: {'en': 'Travel distance', 'ja': '移動する距離', 'ja-Hira': 'すすむきょり'}
        };
        try {
            expect(localizedLabel(options)).toBe('Travel distance');
            expect(localizedText('Done', '完了', 'かんりょう', options)).toBe('Done');

            locale = 'ja-Hira';
            expect(localizedLabel(options)).toBe('すすむきょり');
            expect(localizedText('Done', '完了', 'かんりょう', options)).toBe('かんりょう');
        } finally {
            document.documentElement.lang = previousLanguage;
        }
    });

    test('reads the locale getter again whenever the picker is opened', () => {
        let scratchBlocksLocale = 'ja';
        const options = {
            getLocale: () => scratchBlocksLocale,
            labels: {'en': 'Travel distance', 'ja': '移動する距離', 'ja-Hira': 'すすむきょり'}
        };

        expect(localizedLabel(options)).toBe('移動する距離');
        scratchBlocksLocale = 'en';
        expect(localizedLabel(options)).toBe('Travel distance');
        scratchBlocksLocale = 'ja-Hira';
        expect(localizedLabel(options)).toBe('すすむきょり');
    });
});
