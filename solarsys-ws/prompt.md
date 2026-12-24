## API Service 

3. you need to create an API service - this is the service the defines the contract between the frontend and the backend  
2. You need to also define the model entities - these will be the arguments and returned values of the API
3. You need to create some mock data so we can run the application without backend
4. You need to create mockApi implementation that uses the mock data  


I do not expect you to guess the entire API right now - but create the file and folder structure and create a rules file that explains this and explains what to do whenever a new API or model is required


## Widgets and reusable components
In the lib folder, I want you to organize some things that are reusable (maybe even in other projects). Whenever you see that a certain component requires a widget that can be reused - create one in the lib folder. 
1. Widgets are not aware of the application design tokens - they have their own internal tokens and they expose the ability to style them using tokens of their own
2. This is especially crucial for form controls, and other small repeatable elements on the screen
3. You need to modify the rules and also go over the code and see if there are already widgets that can be created. ask me before creating a widget - I want to confirm them

