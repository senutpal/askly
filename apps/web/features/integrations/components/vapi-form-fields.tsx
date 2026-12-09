import {
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@workspace/ui";
import type { UseFormReturn } from "react-hook-form";
import type { FormSchema } from "@/features/customization/schema";
import { useVapiAssistants, useVapiPhoneNumbers } from "../hooks/use-vapi-data";

interface VapiFormFieldProps {
	form: UseFormReturn<FormSchema>;
}
export const VapiFormField = ({ form }: VapiFormFieldProps) => {
	const { data: assistants, isLoading: assistantsLoading } =
		useVapiAssistants();
	const { data: phoneNumbers, isLoading: phoneNumberLoading } =
		useVapiPhoneNumbers();

	const disabled = form.formState.isSubmitting;
	const dialablePhoneNumbers = phoneNumbers.filter(
		(phone): phone is (typeof phoneNumbers)[number] & { number: string } =>
			Boolean(phone.number),
	);

	return (
		<>
			<FormField
				control={form.control}
				name="vapiSettings.assistantId"
				render={({ field }) => (
					<FormItem>
						<FormLabel>Voice Assistant</FormLabel>
						<Select
							disabled={assistantsLoading || disabled}
							onValueChange={field.onChange}
							value={field.value}
						>
							<FormControl>
								<SelectTrigger>
									<SelectValue
										placeholder={
											assistantsLoading
												? "Loading assistants"
												: "Select an assistant"
										}
									/>
								</SelectTrigger>
							</FormControl>
							<SelectContent>
								<SelectItem value="none">None</SelectItem>
								{assistants.map((assistant) => (
									<SelectItem key={assistant.id} value={assistant.id}>
										{assistant.name || "Unnamed Assistant"} -{" "}
										{assistant.model || "Unknown Model"}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<FormDescription>Assistant used for voice calls.</FormDescription>
						<FormMessage />
					</FormItem>
				)}
			/>
			<FormField
				control={form.control}
				name="vapiSettings.phoneNumber"
				render={({ field }) => (
					<FormItem>
						<FormLabel>Phone Number</FormLabel>
						<Select
							disabled={phoneNumberLoading || disabled}
							onValueChange={field.onChange}
							value={field.value}
						>
							<FormControl>
								<SelectTrigger>
									<SelectValue
										placeholder={
											phoneNumberLoading
												? "Loading phone numbers"
												: "Select a phone number"
										}
									/>
								</SelectTrigger>
							</FormControl>
							<SelectContent>
								<SelectItem value="none">None</SelectItem>
								{dialablePhoneNumbers.map((phone) => (
									<SelectItem key={phone.id} value={phone.number}>
										<span className="tabular-nums">{phone.number}</span>
										{phone.name ? ` - ${phone.name}` : ""}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<FormDescription>
							Phone number used for voice calls.
						</FormDescription>
						<FormMessage />
					</FormItem>
				)}
			/>
		</>
	);
};
