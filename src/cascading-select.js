/**
 * Web Component for interdependent select form elements, where the available options in a dependent selection list are based on the selection in a parent or control list.
 *
 * Use it like this:
 * ```html
 * <cascading-select>
 *    <fieldset>
 *        <legend>Where do you want to go bouldering?</legend>
 *        <label for="city">City</label>
 *        <select id="city" name="city" data-dependent-id="gym">
 *            <option value="">Please choose a city</option>
 *            <option
 *                value="1"
 *                data-dependent-options='[
 *                    { "value": "", "label": "Please choose a gym" },
 *                    { "value": "d11", "label": "Boulders Habitat Bonn" },
 *                    { "value": "d12", "label": "Boulders Habitat Beuel" }
 *                ]'
 *            >
 *        </select>
 *        <label for="gym">Gym</label>
 *        <select id="gym">
 *            <option value="">Please choose a gym</option>
 *        </select>
 *    </fieldset>
 * </cascading-select>
 * ```
 *
 * @attr {boolean} always-show-dependent - Controls whether the dependent select should be shown in a disabled state if the parent choice has no child options
 * @reference Documentation https://github.com/webfactory/cascading-select/blob/main/README.md
 */
class CascadingSelect extends HTMLElement {
        static get observedAttributes() {
            return ["always-show-dependent"];
        }

    constructor() {
        super();

        /** @internal */
        this.alwaysShowDependent = this.hasAttribute('always-show-dependent');
    }

    connectedCallback() {
        this._connect();
    }

    disconnectedCallback() {
        this.parentSelect.removeEventListener('change', this.updateDependentSelect);
    }

    /** @internal */
    _connect() {
        if (this.children.length) {
            this._init();
            return;
        }

        // Children from the Light DOM not yet available, watch it for init
        this._observer = new MutationObserver(this._init.bind(this));
        this._observer.observe(this, { childList: true });
    }

    /** @internal */
    _init() {
        if (this.initialized) {
            return;
        }

        this.parentSelect = this.querySelector('[data-dependent-id]');
        this.dependentSelectId = this.parentSelect.getAttribute('data-dependent-id');
        this.dependentSelect = this.querySelector(`#${this.dependentSelectId}`);
        this.dependentLabel = this.querySelector(`[for=${this.dependentSelectId}]`);
        this.initiallySelectedDependentOptionValue = this.dependentSelect.value;

        this.parentSelect.addEventListener('change', this.updateDependentSelect.bind(this));

        this.updateDependentSelect();

        this.initialized = true;
    }

    /** @internal */
    updateDependentSelect() {
        const selectedParentOption = this.parentSelect.options[this.parentSelect.selectedIndex];
        const selectedParentOptionDependents = selectedParentOption.dataset.dependentOptions;
        let hasInitiallySelectedOption = false;

        this.dependentSelect.value = '';

        if (selectedParentOptionDependents) {
            const dependentOptionsData = JSON.parse(selectedParentOptionDependents);

            this.dependentSelect.innerHTML = '';

            dependentOptionsData.forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.value;
                optionElement.textContent = option.label;

                // select.value always returns and thus this.initiallySelectedDependentOptionValue always contains a string;
                // we need to make sure the option.value retrieved from data-dependent-options (JSON) is also a string
                if (!this.initialized && option.value.toString() === this.initiallySelectedDependentOptionValue) {
                    hasInitiallySelectedOption = true;
                }

                this.dependentSelect.appendChild(optionElement.cloneNode(true));
            });

            if (hasInitiallySelectedOption) {
                this.dependentSelect.value = this.initiallySelectedDependentOptionValue;
            }

            this.enableDependent();
            this.showDependent();
        } else {
            this.setInactiveDependentVisibility();
        }
    }

    /** @internal */
    setInactiveDependentVisibility() {
        if (this.alwaysShowDependent) {
            this.disableDependent();
            this.showDependent();
        } else {
            this.hideDependent();
        }
    }

    /** @internal */
    enableDependent() {
        this.dependentSelect.removeAttribute("aria-disabled");
    }

    /** @internal */
    disableDependent() {
        this.dependentSelect.setAttribute("aria-disabled", "true");
    }

    /** @internal */
    showDependent() {
        this.dependentLabel.removeAttribute("hidden");
        this.dependentSelect.removeAttribute("hidden");
    }

    /** @internal */
    hideDependent() {
        this.dependentLabel.setAttribute("hidden", "hidden");
        this.dependentSelect.setAttribute("hidden", "hidden");
    }
}

customElements.define('cascading-select', CascadingSelect);
