import tkinter as tk

def show_question():
    question = entry.get()
    parts = question.split("-")
    num1 = int(parts[0])
    num2 = int(parts[1])
    result = num1 - num2

    canvas.delete("all")

    # Convert numbers into digit lists
    digits1 = [int(d) for d in str(num1)]
    digits2 = [int(d) for d in str(num2)]
    while len(digits2) < len(digits1):
        digits2.insert(0, 0)

    x_base = 210
    y_base = 100
    spacing = 40

    # Draw question digits
    for i, d in enumerate(digits1):
        canvas.create_text(x_base + i * spacing, y_base, text=str(d),
                           font=("Arial", 36, "bold"), fill="darkblue")
    # Draw subtrahend digits
    for i, d in enumerate(digits2):
        canvas.create_text(x_base + i * spacing, y_base + 50, text=str(d),
                           font=("Arial", 36, "bold"), fill="darkblue")

    # Minus sign and line
    canvas.create_text(x_base - 30, y_base + 50, text="-", font=("Arial", 36, "bold"), fill="darkblue")
    canvas.create_line(x_base - 40, y_base + 65, x_base + len(digits1) * spacing, y_base + 65,
                       width=3, fill="darkblue")

    # Align result digits column by column
    result_digits = [int(d) for d in str(result)]
    while len(result_digits) < len(digits1):
        result_digits.insert(0, 0)  # pad with leading zeros for alignment

    for i, d in enumerate(result_digits):
        canvas.create_text(x_base + i * spacing, y_base + 100, text=str(d),
                           font=("Arial", 36, "bold"), fill="darkblue")

    # Borrowing logic with cascading
    borrow_marks = []
    for i in range(len(digits1) - 1, -1, -1):
        if digits1[i] < digits2[i]:
            j = i - 1
            while j >= 0 and digits1[j] == 0:
                digits1[j] = 9
                j -= 1
            digits1[j] -= 1
            digits1[i] += 10
            borrow_marks.append((j, i))

    # Draw borrowing marks and strike-throughs (no green arrow)
    for b_from, b_to in borrow_marks:
        x_from = x_base + b_from * spacing
        x_to = x_base + b_to * spacing
        borrowed_value = digits1[b_to]

        # Borrowed numbers above
        canvas.create_text(x_from, y_base - 40, text=str(digits1[b_from]),
                           font=("Arial", 18, "bold"), fill="orange")
        canvas.create_text(x_to, y_base - 40, text=str(borrowed_value),
                           font=("Arial", 18, "bold"), fill="orange")

        # Strike-through the digit that lent
        canvas.create_line(x_from - 15, y_base - 15, x_from + 15, y_base + 15,
                           fill="black", width=3)

root = tk.Tk()
root.title("Borrowing Subtraction Visual")

entry = tk.Entry(root, font=("Arial", 16))
entry.pack(pady=10)
entry.insert(0, "")

button = tk.Button(root, text="Show", font=("Arial", 14), command=show_question)
button.pack(pady=5)

canvas = tk.Canvas(root, width=500, height=300, bg="white")
canvas.pack()

root.mainloop()
