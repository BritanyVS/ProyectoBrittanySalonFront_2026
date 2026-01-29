'use client';

import { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { CreateServiceRequest, UpdateServiceRequest, Service} from "@/models/Appointment";
import { AppointmentServices } from "@/services/appointmentService";
import { AlertService } from  '@/components/common/AlertService';
import 'bootstrap/dist/css/bootstrap.min.css';

interface AppointmentFormProps {}
