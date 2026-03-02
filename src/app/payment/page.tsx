
"use client";

import { useEffect, useState } from "react";
import { PaymentService } from "@/services/payment.service";
import { AppointmentService } from "@/services/appointment.service";
import { Payment } from "@/models/Payment";
import { Appointment } from "@/models/Appointment";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import "bootstrap/dist/css/bootstrap.min.css";
import { AlertService } from "@/components/common/AlertService";

export default function PaymentListPage() {
	const [payments, setPayments] = useState<Payment[]>([]);
	const [appointmentMap, setAppointmentMap] = useState<Map<number, Appointment>>(new Map());
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [searchTerm, setSearchTerm] = useState("");
	const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
	const [showModal, setShowModal] = useState(false);

	useEffect(() => {
		loadPayments();
		require("bootstrap/dist/js/bootstrap.bundle.min.js");
	}, []);

	const loadPayments = async () => {
		try {
			setLoading(true);
			const data = await PaymentService.getPaymentsByStatus(true);
			setPayments(data);

			// Cargar datos de citas
			if (data.length > 0) {
				const appointmentIds = [...new Set(data.map(p => p.appointmentId).filter((id): id is number => id !== null && id !== undefined && id > 0))];
				const appointments = await Promise.all(
					appointmentIds.map(id => AppointmentService.getAppointmentById(id).catch(() => null))
				);

				const appointmentMapData = new Map<number, Appointment>();
				appointments.forEach(apt => {
					if (apt) {
						appointmentMapData.set(apt.appointmentId!, apt);
					}
				});

				setAppointmentMap(appointmentMapData);
			}
		} catch (err) {
			setError("Error al cargar los pagos");
			console.error(err);
		} finally {
			setLoading(false);
		}
	};

	const handleDeactivate = async (payment: Payment) => {
		// Validar que la cita no esté en estado finalizado
		if (payment.appointmentId) {
			const appointment = appointmentMap.get(payment.appointmentId);
			if (appointment && ['Finalizada', 'Completada', 'Completed', 'Finished'].includes(appointment.appointmentStatus || '')) {
				await AlertService.error(
					'No se puede desactivar',
					'No puedes desactivar un pago de una cita que ya ha sido finalizada'
				);
				return;
			}
		}

		const confirmed = await AlertService.confirm(
			"¿Desactivar pago?",
			`¿Estás seguro de desactivar el pago de ₡${payment.amount}? Esta acción no se puede deshacer.`,
			"Sí, desactivar",
			"Cancelar"
		);

		if (confirmed) {
			try {
				await PaymentService.deactivatePayment(payment.paymentId);
				await AlertService.success("¡Desactivado!", "El pago ha sido desactivado correctamente");
				loadPayments();
			} catch (err) {
				await AlertService.error("Error", "No se pudo desactivar el pago");
				console.error(err);
			}
		}
	};

	const handleViewPayment = (payment: Payment) => {
		setSelectedPayment(payment);
		setShowModal(true);
	};

	const closeModal = () => {
		setShowModal(false);
		setSelectedPayment(null);
	};

	const filteredPayments = payments
		.filter((payment) =>
			payment.paymentMethod?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			payment.paymentStatus?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			payment.amount.toString().includes(searchTerm)
		);

	if (loading) {
		return (
			<>
				<Navbar />
				<div className="container mt-5 text-center">
					<div className="spinner-border" role="status" />
				</div>
				<Footer />
			</>
		);
	}

	return (
		<ProtectedRoute>
			<Navbar />

			<main className="container py-5">
				<div className="d-flex justify-content-between align-items-center mb-4">
					<h1>Pagos</h1>
					<div className="d-flex gap-2">
						<a href="/payment/deactivated" className="btn btn-secondary">
							<i className="bi bi-archive me-2"></i>
							Desactivados
						</a>
					</div>
				</div>

				{error && <div className="alert alert-danger">{error}</div>}

				<div className="card shadow mb-4">
					<div className="card-body">
						<label className="form-label">
							<i className="bi bi-search me-2"></i>
							Buscar pago
						</label>
						<input
							type="text"
							className="form-control"
							placeholder="Buscar por método, estado o monto..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
						{searchTerm && (
							<small className="text-muted mt-2 d-block">
								Mostrando {filteredPayments.length} de {payments.length}
							</small>
						)}
					</div>
				</div>

				<div className="card shadow">
					<div className="card-body table-responsive">
						<table className="table table-hover align-middle">
							<thead className="table-light">
								<tr>
									<th>#</th>
									<th>Monto</th>
									<th>Estado</th>
									<th>Fecha</th>
									<th>Método</th>
									<th>ID Cita</th>
									<th className="text-center">Acciones</th>
								</tr>
							</thead>
							<tbody>
								{filteredPayments.length === 0 ? (
									<tr>
										<td colSpan={7} className="text-center py-5 text-muted">
											No se encontraron pagos
										</td>
									</tr>
								) : (
									filteredPayments.map((payment, index) => (
										<tr key={payment.paymentId}>
											<td className="fw-bold text-muted">{index + 1}</td>
											<td>
												<strong>₡{payment.amount}</strong>
											</td>
											<td>
												<span className={`badge ${payment.paymentStatus === "Pagado" ? "bg-success" : "bg-warning"}`}>
													{payment.paymentStatus || "-"}
												</span>
											</td>
											<td>{payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : "-"}</td>
											<td>{payment.paymentMethod || "-"}</td>
											<td>{payment.appointmentId}</td>
											<td>
												<div className="d-flex justify-content-center gap-2">
													<button
														className="btn btn-sm btn-outline-info"
														onClick={() => handleViewPayment(payment)}
													>
														<i className="bi bi-eye"></i>
													</button>
													<a
														href={`/payment/update/${payment.paymentId}`}
														className="btn btn-sm btn-outline-warning"
													>
														<i className="bi bi-pencil"></i>
													</a>
													<button
														className="btn btn-sm btn-outline-danger"
														onClick={() => handleDeactivate(payment)}
													>
														<i className="bi bi-trash"></i>
													</button>
												</div>
											</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>
				</div>
			</main>

			{showModal && selectedPayment && (
				<div
					className="modal fade show"
					style={{ display: "block", backgroundColor: "rgba(0,0,0,0.5)" }}
					onClick={closeModal}
				>
					<div
						className="modal-dialog modal-dialog-centered modal-lg"
						onClick={(e) => e.stopPropagation()}
					>
						<div className="modal-content">
							<div className="modal-header bg-info text-white">
								<h5 className="modal-title">Detalles del Pago</h5>
								<button className="btn-close btn-close-white" onClick={closeModal} />
							</div>
							<div className="modal-body">
								<h4>Monto: ₡{selectedPayment.amount}</h4>
								<p><strong>Estado:</strong> {selectedPayment.paymentStatus || "-"}</p>
								<p><strong>Fecha:</strong> {selectedPayment.paymentDate ? new Date(selectedPayment.paymentDate).toLocaleDateString() : "-"}</p>
								<p><strong>Método:</strong> {selectedPayment.paymentMethod || "-"}</p>
								<p><strong>ID Cita:</strong> {selectedPayment.appointmentId}</p>
							</div>
							<div className="modal-footer">
								<button className="btn btn-secondary" onClick={closeModal}>Cerrar</button>
							</div>
						</div>
					</div>
				</div>
			)}

			<Footer />
		</ProtectedRoute>
	);
}
 