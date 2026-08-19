// Calculator with proper operator precedence and full expression evaluation
const calculator = {
    display: document.getElementById('display'),
    expression: '',
    lastWasOperator: false,
    lastWasEquals: false,

    init() {
        this.attachButtonListeners();
        this.attachKeyboardListeners();
    },

    // Attach click listeners to all buttons
    attachButtonListeners() {
        // Number buttons
        document.querySelectorAll('[data-number]').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleNumber(e.target.dataset.number));
        });

        // Operator buttons
        document.querySelectorAll('[data-operator]').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleOperator(e.target.dataset.operator));
        });

        // Action buttons (AC, DEL, =)
        document.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleAction(e.target.dataset.action));
        });
    },

    // Attach keyboard listeners
    attachKeyboardListeners() {
        document.addEventListener('keydown', (e) => {
            // Number keys
            if (/^\d$/.test(e.key)) {
                e.preventDefault();
                this.handleNumber(e.key);
            }
            // Decimal point
            else if (e.key === '.') {
                e.preventDefault();
                this.handleNumber('.');
            }
            // Operators
            else if (e.key === '+') {
                e.preventDefault();
                this.handleOperator('+');
            }
            else if (e.key === '-') {
                e.preventDefault();
                this.handleOperator('−');
            }
            else if (e.key === '*') {
                e.preventDefault();
                this.handleOperator('×');
            }
            else if (e.key === '/') {
                e.preventDefault();
                this.handleOperator('÷');
            }
            else if (e.key === '%') {
                e.preventDefault();
                this.handleOperator('%');
            }
            // Enter or = for calculation
            else if (e.key === 'Enter' || e.key === '=') {
                e.preventDefault();
                this.handleAction('equals');
            }
            // Backspace for delete
            else if (e.key === 'Backspace') {
                e.preventDefault();
                this.handleAction('delete');
            }
            // Escape for clear
            else if (e.key === 'Escape') {
                e.preventDefault();
                this.handleAction('clear');
            }
        });
    },

    // Handle number and decimal input
    handleNumber(num) {
        // Start fresh after equals was pressed
        if (this.lastWasEquals) {
            this.expression = '';
            this.lastWasEquals = false;
        }

        // Handle decimal point
        if (num === '.') {
            const lastNumber = this.getLastNumber();
            // Prevent multiple decimals in same number
            if (lastNumber.includes('.')) {
                return;
            }
            // If no current number, start with 0.
            if (lastNumber === '') {
                this.expression += '0.';
            } else {
                this.expression += '.';
            }
        } else {
            // Regular digit
            const lastNumber = this.getLastNumber();
            // Replace leading zero with new digit
            if (lastNumber === '0') {
                this.expression = this.expression.slice(0, -1) + num;
            } else {
                this.expression += num;
            }
        }

        this.lastWasOperator = false;
        this.updateDisplay();
    },

    // Handle operator input
    handleOperator(op) {
        // Prevent operator at the very start
        if (this.expression === '') {
            return;
        }

        // Prevent consecutive operators by replacing the last one
        if (this.lastWasOperator) {
            this.expression = this.expression.slice(0, -1) + op;
        } else {
            this.expression += op;
        }

        this.lastWasOperator = true;
        this.lastWasEquals = false;
        this.updateDisplay();
    },

    // Handle actions (AC, DEL, =)
    handleAction(action) {
        switch (action) {
            case 'clear':
                this.expression = '';
                this.lastWasOperator = false;
                this.lastWasEquals = false;
                this.updateDisplay();
                break;

            case 'delete':
                this.expression = this.expression.slice(0, -1);
                // Check if last char is an operator
                const operators = ['÷', '×', '−', '+', '%'];
                this.lastWasOperator = operators.some(op => this.expression.endsWith(op));
                this.updateDisplay();
                break;

            case 'equals':
                if (this.expression === '' || this.lastWasOperator) {
                    return;
                }
                this.evaluate();
                break;
        }
    },

    // Get the last number in the expression (digits after last operator)
    getLastNumber() {
        const operators = ['÷', '×', '−', '+', '%'];
        for (let i = this.expression.length - 1; i >= 0; i--) {
            if (operators.includes(this.expression[i])) {
                return this.expression.slice(i + 1);
            }
        }
        return this.expression;
    },

    // Evaluate the complete expression
    evaluate() {
        try {
            // Reject invalid expressions: empty or ending with operator
            if (this.expression === '' || this.lastWasOperator) {
                return;
            }

            const result = this.evaluateExpression(this.expression);

            // Handle errors: division by zero or invalid calculation
            if (!isFinite(result)) {
                this.display.value = 'Cannot divide by 0';
                this.expression = '';
                this.lastWasOperator = false;
                this.lastWasEquals = true;
                return;
            }

            // Check for NaN (invalid calculation)
            if (isNaN(result)) {
                this.display.value = 'Error';
                this.expression = '';
                this.lastWasOperator = false;
                this.lastWasEquals = false;
                return;
            }

            // Round to avoid floating point errors (e.g., 0.1 + 0.2 = 0.3)
            const rounded = parseFloat(result.toFixed(10));
            this.expression = rounded.toString();
            this.lastWasOperator = false;
            this.lastWasEquals = true;
            this.updateDisplay();
        } catch (error) {
            // Catch any unexpected errors
            this.display.value = 'Error';
            this.expression = '';
            this.lastWasOperator = false;
            this.lastWasEquals = false;
        }
    },

    // Main expression evaluator with proper operator precedence
    evaluateExpression(expr) {
        // STEP 1: Validate that expression contains only allowed characters
        // Allowed: 0-9, ., +, -, *, /, %
        // Also allow display operators: −, ×, ÷
        const allowedCharRegex = /^[0-9+\-*/%·×÷.]+$/;
        if (!allowedCharRegex.test(expr)) {
            throw new Error('Invalid characters in expression');
        }

        // Normalize display operators to standard math operators
        let normalized = expr
            .replace(/−/g, '-')
            .replace(/×/g, '*')
            .replace(/÷/g, '/');

        // STEP 2: Tokenize the expression into numbers and operators
        const tokens = this.tokenize(normalized);
        if (tokens.length === 0) return 0;

        // STEP 3: Validate token structure and content
        this.validateTokenStructure(tokens);

        // Evaluate with proper precedence: *, /, % first, then +, -
        return this.evaluateTokens(tokens);
    },

    // Tokenize expression string into array of numbers and operators
    // This is now a simple regex split that returns all matched tokens
    tokenize(expr) {
        // Match numbers (including decimals) and operators
        const regex = /([+\-*/%]|\d+\.?\d*)/g;
        const matches = expr.match(regex);
        return matches || [];
    },

    // Validate token structure: must follow pattern num op num op num ...
    // Percentages are allowed: num op num % is valid
    validateTokenStructure(tokens) {
        const operators = ['+', '-', '*', '/', '%'];
        
        // Must have at least one token
        if (tokens.length === 0) {
            throw new Error('Empty expression');
        }

        // Expression must end with either:
        // - A number (odd-length: num op num op num)
        // - A percentage (even-length ending in %: num op num %)
        const lastToken = tokens[tokens.length - 1];
        const isLastTokenNumber = /^\d+\.?\d*$/.test(lastToken);
        const isLastTokenPercent = lastToken === '%';
        
        if (!isLastTokenNumber && !isLastTokenPercent) {
            throw new Error('Invalid expression: must end with number or %');
        }

        // For odd-length tokens, they must follow: num op num op num
        if (tokens.length % 2 === 1) {
            // Standard pattern: num op num op num
            for (let i = 0; i < tokens.length; i++) {
                const token = tokens[i];
                
                if (i % 2 === 0) {
                    // Even indices must be numbers
                    const num = parseFloat(token);
                    if (isNaN(num) || token === '') {
                        throw new Error('Invalid number in expression');
                    }
                    if (!(/^\d+\.?\d*$/.test(token))) {
                        throw new Error('Invalid number format');
                    }
                } else {
                    // Odd indices must be operators (not %)
                    if (!operators.includes(token) || token === '%') {
                        throw new Error('Invalid operator in expression');
                    }
                }
            }
        } else {
            // Even-length tokens: must be num op num op num %
            // The last token must be '%'
            if (lastToken !== '%') {
                throw new Error('Invalid expression: even-length must end with %');
            }
            
            for (let i = 0; i < tokens.length; i++) {
                const token = tokens[i];
                
                if (i === tokens.length - 1) {
                    // Last token must be %
                    if (token !== '%') {
                        throw new Error('Invalid expression: malformed');
                    }
                } else if (i % 2 === 0) {
                    // Even indices (except last) must be numbers
                    const num = parseFloat(token);
                    if (isNaN(num) || token === '') {
                        throw new Error('Invalid number in expression');
                    }
                    if (!(/^\d+\.?\d*$/.test(token))) {
                        throw new Error('Invalid number format');
                    }
                } else {
                    // Odd indices (not last) must be operators
                    if (!operators.includes(token)) {
                        throw new Error('Invalid operator in expression');
                    }
                }
            }
        }
    },

    // Evaluate tokens with proper operator precedence
    evaluateTokens(tokens) {
        // FIRST PASS: Handle percentage tokens with consistent behavior
        // Percentage behavior:
        // - 200 × 10% = 20   (10% becomes 0.1, then 200 × 0.1 = 20)
        // - 200 ÷ 10% = 2000 (10% becomes 0.1, then 200 ÷ 0.1 = 2000)
        // - 200 + 10% = 220  (10% of 200 = 20, then 200 + 20 = 220)
        // - 200 − 10% = 180  (10% of 200 = 20, then 200 - 20 = 180)
        for (let i = 0; i < tokens.length; i++) {
            if (tokens[i] === '%') {
                // Percentage must not be at start and must have operator before it
                if (i < 2) {
                    throw new Error('Invalid percentage syntax');
                }

                // Get the base value (first operand in expression)
                const baseValue = parseFloat(tokens[0]);
                // Get the percentage number (the number before %)
                const percentValue = parseFloat(tokens[i - 1]);
                // Get the operator (before the number)
                const operator = tokens[i - 2];

                let calculatedValue;
                // For *, ÷: percentage is converted to decimal (e.g., 10% = 0.10)
                // For +, −: percentage is calculated as "X% of base value"
                if (operator === '*' || operator === '/') {
                    calculatedValue = percentValue / 100;
                } else {
                    calculatedValue = (baseValue * percentValue) / 100;
                }

                // Replace the percentage number with calculated value
                tokens[i - 1] = calculatedValue.toString();
                // Remove the % operator
                tokens.splice(i, 1);
                i--;
            }
        }

        // SECOND PASS: Handle *, / left-to-right (higher precedence)
        let i = 1;
        while (i < tokens.length) {
            if (tokens[i] === '*' || tokens[i] === '/') {
                const left = parseFloat(tokens[i - 1]);
                const operator = tokens[i];
                const right = parseFloat(tokens[i + 1]);

                // Validate operands are valid numbers
                if (isNaN(left) || isNaN(right)) {
                    throw new Error('Invalid operand in expression');
                }

                let result;
                if (operator === '*') {
                    result = left * right;
                } else {
                    // Division by zero: return Infinity to signal error
                    if (right === 0) {
                        return Infinity;
                    }
                    result = left / right;
                }

                // Replace three tokens with result
                tokens.splice(i - 1, 3, result);
            } else {
                i += 2;
            }
        }

        // THIRD PASS: Handle +, - left-to-right (lower precedence)
        i = 1;
        while (i < tokens.length) {
            if (tokens[i] === '+' || tokens[i] === '-') {
                const left = parseFloat(tokens[i - 1]);
                const operator = tokens[i];
                const right = parseFloat(tokens[i + 1]);

                // Validate operands are valid numbers
                if (isNaN(left) || isNaN(right)) {
                    throw new Error('Invalid operand in expression');
                }

                let result;
                if (operator === '+') {
                    result = left + right;
                } else {
                    result = left - right;
                }

                // Replace three tokens with result
                tokens.splice(i - 1, 3, result);
            } else {
                i += 2;
            }
        }

        // Validate final result
        if (tokens.length !== 1) {
            throw new Error('Invalid expression: could not reduce to single value');
        }

        const finalResult = parseFloat(tokens[0]);
        
        // Check for NaN in final result
        if (isNaN(finalResult)) {
            throw new Error('Invalid calculation result');
        }

        return finalResult;
    },

    // Update display
    updateDisplay() {
        this.display.value = this.expression || '0';
    },
};

// Initialize calculator when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    calculator.init();
    calculator.updateDisplay();
});