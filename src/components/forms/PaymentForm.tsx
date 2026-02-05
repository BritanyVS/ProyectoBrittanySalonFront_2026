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

	const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
		const { name, value } = e.target;
		setForm((prev) => ({
			...prev,
			[name]: name === "amount" || name === "appointmentId" ? Number(value) : value,
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		await onSubmit(form);
	};

	return (
		<div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
			<div className="card service-card p-4 w-100" style={{ maxWidth: 480, background: "#fff8f0", borderRadius: 20, boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>
				<div className="card-header card-header-pink mb-3 text-center" style={{ borderRadius: 12 }}>
					<h2 className="mb-0" style={{ color: "#8B6F47", fontWeight: 700 }}>Registrar Pago</h2>
				</div>
				<form onSubmit={handleSubmit}>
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
							<option value="Tarjeta">Tarjeta</option>
							<option value="Transferencia">Transferencia</option>
						</select>
					</div>
					<div className="mb-3">
						<label className="form-label fw-bold" style={{ color: "#8B6F47" }}>ID de Cita</label>
						<input
							type="number"
							name="appointmentId"
							className="form-control login-input"
							min={1}
							value={form.appointmentId}
							onChange={handleChange}
							required
							style={{ borderRadius: 8, border: "1px solid #e0e0e0", background: "#f8f9fa", fontWeight: 500 }}
						/>
					</div>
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
