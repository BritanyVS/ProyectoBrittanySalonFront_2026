"use client";
import { useState } from "react";
import { PaymentCreateDto } from "@/models/Payment";

interface PaymentFormProps {
	onSubmit: (data: PaymentCreateDto) => Promise<void>;
	loading?: boolean;
	error?: string | null;
	success?: boolean;
	initialValues?: Partial<PaymentCreateDto>;
}

export default function PaymentForm({
	onSubmit,
	loading = false,
	error = null,
	success = false,
	initialValues = {},
}: PaymentFormProps) {
	const [form, setForm] = useState<PaymentCreateDto>({
		amount: initialValues.amount ?? 0,
		paymentStatus: initialValues.paymentStatus ?? "Pagado",
		paymentDate: initialValues.paymentDate ?? new Date().toISOString().slice(0, 10),
		paymentMethod: initialValues.paymentMethod ?? "Efectivo",
		appointmentId: initialValues.appointmentId ?? 0,
	});

	const [validationError, setValidationError] = useState<string | null>(null);

	const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
		const { name, value } = e.target;
		setForm((prev) => ({
			...prev,
			[name]: name === "amount" || name === "appointmentId" ? Number(value) : value,
		}));
		setValidationError(null);
	};

	const validateForm = (): boolean => {
		// Validar que el monto sea positivo
		if (!form.amount || form.amount <= 0) {
			setValidationError("El monto debe ser mayor a 0");
			return false;
		}

		// Validar que el estado sea válido
		if (!["Pagado", "Pendiente", "Abono"].includes(form.paymentStatus || "")) {
			setValidationError("Estado de pago inválido");
			return false;
		}

		// Validar que el método de pago sea válido
		if (!["Efectivo", "SINPE"].includes(form.paymentMethod || "")) {
			setValidationError("El método de pago debe ser 'Efectivo' o 'SINPE'");
			return false;
		}

		// Validar que la fecha no sea futura
		const paymentDate = new Date(form.paymentDate);
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		paymentDate.setHours(0, 0, 0, 0);

		if (paymentDate > today) {
			setValidationError("La fecha de pago no puede ser futura");
			return false;
		}

		// Validar que haya fecha de pago
		if (!form.paymentDate) {
			setValidationError("La fecha de pago es requerida");
			return false;
		}

		// Validar que haya appointmentId
		if (!form.appointmentId || form.appointmentId <= 0) {
			setValidationError("Debe estar asociado a una cita");
			return false;
		}

		return true;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		
		if (!validateForm()) {
			return;
		}

		await onSubmit(form);
	};

	return (
		<div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
			<div className="card service-card p-4 w-100" style={{ maxWidth: 480, background: "#fff8f0", borderRadius: 20, boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>
				<div className="card-header card-header-pink mb-3 text-center" style={{ borderRadius: 12 }}>
					<h2 className="mb-0" style={{ color: "#8B6F47", fontWeight: 700 }}>Registrar Pago</h2>
				</div>
				<form onSubmit={handleSubmit}>
					{/* Input hidden para appointmentId */}
					<input
						type="hidden"
						name="appointmentId"
						value={form.appointmentId}
						onChange={handleChange}
					/>
					
					<div className="mb-3">
						<label className="form-label fw-bold" style={{ color: "#8B6F47" }}>Monto</label>
						<input
							type="number"
							name="amount"
							className="form-control login-input"
							min={0}
							value={form.amount}
							onChange={handleChange}
							required
							style={{ borderRadius: 8, border: "1px solid #e0e0e0", background: "#f8f9fa", fontWeight: 500 }}
						/>
					</div>
					<div className="mb-3">
						<label className="form-label fw-bold" style={{ color: "#8B6F47" }}>Estado</label>
						<select
							name="paymentStatus"
							className="form-select login-input"
							value={form.paymentStatus}
							onChange={handleChange}
							required
							style={{ borderRadius: 8, border: "1px solid #e0e0e0", background: "#f8f9fa", fontWeight: 500 }}
						>
							<option value="Pagado">Pagado</option>
							<option value="Pendiente">Pendiente</option>
						</select>
					</div>
					<div className="mb-3">
						<label className="form-label fw-bold" style={{ color: "#8B6F47" }}>Fecha de Pago</label>
						<input
							type="date"
							name="paymentDate"
							className="form-control login-input"
							value={form.paymentDate}
							onChange={handleChange}
							max={new Date().toISOString().split('T')[0]}
							required
							style={{ borderRadius: 8, border: "1px solid #e0e0e0", background: "#f8f9fa", fontWeight: 500 }}
						/>
					</div>
					<div className="mb-3">
						<label className="form-label fw-bold" style={{ color: "#8B6F47" }}>Método de Pago</label>
						<select
							name="paymentMethod"
							className="form-select login-input"
							value={form.paymentMethod}
							onChange={handleChange}
							required
							style={{ borderRadius: 8, border: "1px solid #e0e0e0", background: "#f8f9fa", fontWeight: 500 }}
						>
							<option value="Efectivo">Efectivo</option>
							<option value="SINPE">SINPE</option>
						</select>
					</div>
					{validationError && <div className="alert alert-danger mb-3">{validationError}</div>}
					{error && <div className="alert alert-danger mb-3">{error}</div>}
					{success && <div className="alert alert-success mb-3">Pago registrado correctamente</div>}
					<button
						type="submit"
						className="btn btn-login-modern w-100"
						disabled={loading}
						style={{ fontWeight: 600, fontSize: "1.1rem", borderRadius: 10, padding: "12px 0" }}
					>
						{loading ? "Registrando..." : "Registrar Pago"}
					</button>
				</form>
			</div>
		</div>
	);
}
