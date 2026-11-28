// Único lugar donde se decide QUÉ base de datos usa la aplicación.
// Si algún día el taller cambia de Supabase a otra base de datos,
// solo se cambia este archivo; las páginas y formularios no se tocan.
import { supabase } from "./supabase";
import { crearRepositorioRepuestos } from "./repositorioRepuestos";

export const repositorio = crearRepositorioRepuestos(supabase);